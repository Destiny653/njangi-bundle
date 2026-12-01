import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, count, desc, eq, gte, lte } from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import {
  computeTrialBalance,
  DEFAULT_COA_TEMPLATES,
  JournalLineInput,
  validateBalancedJournalLines,
} from '../../common/finance/accounting.util';
import { generateUniqueReference } from '../../common/finance/money.util';

export { DEFAULT_COA_TEMPLATES };

@Injectable()
export class AccountingService {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async ensureDefaultChartOfAccounts(
    organisationId: string,
    isDemo = false,
    tx?: NodePgDatabase<typeof schema>,
  ) {
    const executor = tx || this.db;
    const existing = await executor
      .select()
      .from(schema.chartOfAccounts)
      .where(eq(schema.chartOfAccounts.organisationId, organisationId));

    if (existing.length > 0) return existing;

    const rows = await executor
      .insert(schema.chartOfAccounts)
      .values(
        DEFAULT_COA_TEMPLATES.map((tpl) => ({
          organisationId,
          code: tpl.code,
          name: tpl.name,
          category: tpl.category,
          subType: tpl.subType,
          normalBalance: tpl.normalBalance,
          isSystem: true,
          isActive: true,
          isDemo,
        })),
      )
      .returning();

    // Also create default open monthly financial period if none exists
    const existingPeriods = await executor
      .select()
      .from(schema.financialPeriods)
      .where(eq(schema.financialPeriods.organisationId, organisationId))
      .limit(1);

    if (existingPeriods.length === 0) {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      const label = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      await executor.insert(schema.financialPeriods).values({
        organisationId,
        name: label,
        periodType: 'monthly',
        startDate: start,
        endDate: end,
        status: 'open',
        isDemo,
      });
    }

    return rows;
  }

  async getAccountBySubType(
    organisationId: string,
    subType: string,
    tx?: NodePgDatabase<typeof schema>,
  ) {
    const coa = await this.ensureDefaultChartOfAccounts(organisationId, false, tx);
    const match = coa.find((a) => a.subType === subType);
    if (!match) {
      throw new NotFoundException(`Chart of accounts missing subType "${subType}"`);
    }
    return match;
  }

  async getChannelAssetSubType(channel?: string): Promise<string> {
    if (channel === 'mobile_money') return 'mobile_money';
    if (channel === 'bank_transfer' || channel === 'online_payment' || channel === 'card') {
      return 'bank';
    }
    return 'cash';
  }

  async postJournalEntry(params: {
    organisationId: string;
    sourceType: string;
    sourceId?: string;
    description: string;
    transactionDate?: Date;
    createdBy?: string;
    approvedBy?: string;
    lines: JournalLineInput[];
    metadata?: Record<string, unknown>;
    isDemo?: boolean;
    tx?: NodePgDatabase<typeof schema>;
  }) {
    const run = async (executor: NodePgDatabase<typeof schema>) => {
      const txDate = params.transactionDate || new Date();

      // Check financial period lock if a closed period covers txDate
      const [closedPeriod] = await executor
        .select()
        .from(schema.financialPeriods)
        .where(
          and(
            eq(schema.financialPeriods.organisationId, params.organisationId),
            eq(schema.financialPeriods.status, 'closed'),
            lte(schema.financialPeriods.startDate, txDate),
            gte(schema.financialPeriods.endDate, txDate),
          ),
        )
        .limit(1);

      if (closedPeriod) {
        throw new ForbiddenException(
          `Financial period "${closedPeriod.name}" is closed for posting`,
        );
      }

      const [openPeriod] = await executor
        .select()
        .from(schema.financialPeriods)
        .where(
          and(
            eq(schema.financialPeriods.organisationId, params.organisationId),
            lte(schema.financialPeriods.startDate, txDate),
            gte(schema.financialPeriods.endDate, txDate),
          ),
        )
        .limit(1);

      const validated = validateBalancedJournalLines(params.lines);

      const [entry] = await executor
        .insert(schema.journalEntries)
        .values({
          organisationId: params.organisationId,
          periodId: openPeriod?.id || null,
          reference: generateUniqueReference('JRN'),
          sourceType: params.sourceType,
          sourceId: params.sourceId || null,
          transactionDate: txDate,
          postingDate: new Date(),
          description: params.description,
          totalDebit: validated.totalDebit,
          totalCredit: validated.totalCredit,
          status: 'posted',
          createdBy: params.createdBy || null,
          approvedBy: params.approvedBy || null,
          metadata: params.metadata || null,
          isDemo: Boolean(params.isDemo),
        })
        .returning();

      const lines = await executor
        .insert(schema.journalEntryLines)
        .values(
          validated.normalizedLines.map((l) => ({
            organisationId: params.organisationId,
            journalEntryId: entry.id,
            accountId: l.accountId,
            memberId: l.memberId || null,
            fundId: l.fundId || null,
            debit: l.debit,
            credit: l.credit,
            description: l.description || params.description,
            isDemo: Boolean(params.isDemo),
          })),
        )
        .returning();

      return { ...entry, lines };
    };

    if (params.tx) return run(params.tx);
    return this.db.transaction(async (tx) => run(tx as any));
  }

  async reverseJournalEntry(
    organisationId: string,
    journalId: string,
    actorUserId?: string,
    reason?: string,
  ) {
    return this.db.transaction(async (tx) => {
      const [original] = await tx
        .select()
        .from(schema.journalEntries)
        .where(
          and(
            eq(schema.journalEntries.id, journalId),
            eq(schema.journalEntries.organisationId, organisationId),
          ),
        )
        .limit(1);

      if (!original) throw new NotFoundException('Journal entry not found');
      if (original.status === 'reversed') {
        throw new BadRequestException('Journal entry has already been reversed');
      }

      const origLines = await tx
        .select()
        .from(schema.journalEntryLines)
        .where(eq(schema.journalEntryLines.journalEntryId, journalId));

      const reversalLines: JournalLineInput[] = origLines.map((l) => ({
        accountId: l.accountId,
        debit: l.credit,
        credit: l.debit,
        memberId: l.memberId,
        fundId: l.fundId,
        description: `Reversal of ${original.reference}${reason ? `: ${reason}` : ''}`,
      }));

      const reversal = await this.postJournalEntry({
        organisationId,
        sourceType: 'reversal',
        sourceId: original.id,
        description: `Reversal of ${original.reference}${reason ? ` (${reason})` : ''}`,
        createdBy: actorUserId,
        lines: reversalLines,
        isDemo: original.isDemo,
        tx: tx as any,
      });

      await tx
        .update(schema.journalEntries)
        .set({ status: 'reversed' })
        .where(eq(schema.journalEntries.id, original.id));

      await tx
        .update(schema.journalEntries)
        .set({ reversalOfId: original.id })
        .where(eq(schema.journalEntries.id, reversal.id));

      return reversal;
    });
  }

  async getChartOfAccounts(organisationId: string) {
    return this.ensureDefaultChartOfAccounts(organisationId);
  }

  async createAccount(
    organisationId: string,
    dto: {
      code: string;
      name: string;
      category: 'asset' | 'liability' | 'equity' | 'income' | 'expense';
      subType: string;
      description?: string;
    },
  ) {
    const normalBalance =
      dto.category === 'asset' || dto.category === 'expense' ? 'debit' : 'credit';

    const [created] = await this.db
      .insert(schema.chartOfAccounts)
      .values({
        organisationId,
        code: dto.code.trim(),
        name: dto.name.trim(),
        category: dto.category,
        subType: dto.subType.trim(),
        normalBalance,
        isSystem: false,
        description: dto.description,
      })
      .returning();

    return created;
  }

  async listJournals(organisationId: string, page = 1, limit = 25) {
    const safeLimit = Math.min(limit, 100);
    const offset = (page - 1) * safeLimit;

    const [entries, totalRows] = await Promise.all([
      this.db
        .select()
        .from(schema.journalEntries)
        .where(eq(schema.journalEntries.organisationId, organisationId))
        .orderBy(desc(schema.journalEntries.postingDate))
        .limit(safeLimit)
        .offset(offset),
      this.db
        .select({ total: count() })
        .from(schema.journalEntries)
        .where(eq(schema.journalEntries.organisationId, organisationId)),
    ]);

    const lines = await this.db
      .select({
        line: schema.journalEntryLines,
        accountCode: schema.chartOfAccounts.code,
        accountName: schema.chartOfAccounts.name,
      })
      .from(schema.journalEntryLines)
      .innerJoin(
        schema.chartOfAccounts,
        eq(schema.journalEntryLines.accountId, schema.chartOfAccounts.id),
      )
      .where(eq(schema.journalEntryLines.organisationId, organisationId));

    const linesByEntry = new Map<string, any[]>();
    for (const row of lines) {
      const arr = linesByEntry.get(row.line.journalEntryId) || [];
      arr.push({
        ...row.line,
        accountCode: row.accountCode,
        accountName: row.accountName,
      });
      linesByEntry.set(row.line.journalEntryId, arr);
    }

    const total = Number(totalRows[0]?.total ?? 0);
    return {
      data: entries.map((e) => ({
        ...e,
        lines: linesByEntry.get(e.id) || [],
      })),
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  async getTrialBalance(organisationId: string) {
    const coa = await this.ensureDefaultChartOfAccounts(organisationId);
    const lines = await this.db
      .select({
        accountId: schema.journalEntryLines.accountId,
        debit: schema.journalEntryLines.debit,
        credit: schema.journalEntryLines.credit,
      })
      .from(schema.journalEntryLines)
      .innerJoin(
        schema.journalEntries,
        eq(schema.journalEntryLines.journalEntryId, schema.journalEntries.id),
      )
      .where(eq(schema.journalEntries.organisationId, organisationId));

    return computeTrialBalance(coa, lines);
  }

  async getGeneralLedger(organisationId: string, accountId?: string) {
    const filters = [eq(schema.journalEntryLines.organisationId, organisationId)];
    if (accountId) {
      filters.push(eq(schema.journalEntryLines.accountId, accountId));
    }

    return this.db
      .select({
        id: schema.journalEntryLines.id,
        journalEntryId: schema.journalEntryLines.journalEntryId,
        reference: schema.journalEntries.reference,
        postingDate: schema.journalEntries.postingDate,
        entryDescription: schema.journalEntries.description,
        status: schema.journalEntries.status,
        accountId: schema.chartOfAccounts.id,
        accountCode: schema.chartOfAccounts.code,
        accountName: schema.chartOfAccounts.name,
        category: schema.chartOfAccounts.category,
        debit: schema.journalEntryLines.debit,
        credit: schema.journalEntryLines.credit,
      })
      .from(schema.journalEntryLines)
      .innerJoin(
        schema.journalEntries,
        eq(schema.journalEntryLines.journalEntryId, schema.journalEntries.id),
      )
      .innerJoin(
        schema.chartOfAccounts,
        eq(schema.journalEntryLines.accountId, schema.chartOfAccounts.id),
      )
      .where(and(...filters))
      .orderBy(desc(schema.journalEntries.postingDate))
      .limit(200);
  }

  async listPeriods(organisationId: string) {
    await this.ensureDefaultChartOfAccounts(organisationId);
    return this.db
      .select()
      .from(schema.financialPeriods)
      .where(eq(schema.financialPeriods.organisationId, organisationId))
      .orderBy(desc(schema.financialPeriods.startDate));
  }

  async createPeriod(
    organisationId: string,
    dto: { name: string; periodType?: string; startDate: string; endDate: string },
  ) {
    const [created] = await this.db
      .insert(schema.financialPeriods)
      .values({
        organisationId,
        name: dto.name,
        periodType: dto.periodType || 'monthly',
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        status: 'open',
      })
      .returning();
    return created;
  }

  async closePeriod(organisationId: string, id: string, userId?: string) {
    const [updated] = await this.db
      .update(schema.financialPeriods)
      .set({
        status: 'closed',
        closedBy: userId || null,
        closedAt: new Date(),
      })
      .where(
        and(
          eq(schema.financialPeriods.id, id),
          eq(schema.financialPeriods.organisationId, organisationId),
        ),
      )
      .returning();
    if (!updated) throw new NotFoundException('Financial period not found');
    return updated;
  }

  async reopenPeriod(organisationId: string, id: string, userId?: string) {
    const [updated] = await this.db
      .update(schema.financialPeriods)
      .set({
        status: 'reopened',
        reopenedBy: userId || null,
        reopenedAt: new Date(),
      })
      .where(
        and(
          eq(schema.financialPeriods.id, id),
          eq(schema.financialPeriods.organisationId, organisationId),
        ),
      )
      .returning();
    if (!updated) throw new NotFoundException('Financial period not found');
    return updated;
  }
}
