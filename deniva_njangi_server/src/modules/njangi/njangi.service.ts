import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, asc, desc, eq } from 'drizzle-orm';
import { addDays, addMonths, addWeeks } from 'date-fns';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import { AccountingService } from '../accounting/accounting.service';
import { ActivityService } from '../activity/activity.service';
import { DocumentService } from '../document/document.service';
import { NotificationService } from '../notification/notification.service';
import {
  formatMinorUnits,
  generateUniqueReference,
  parseMoneyToMinorUnits,
} from '../../common/finance/money.util';

@Injectable()
export class NjangiService {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly accountingService: AccountingService,
    private readonly activityService: ActivityService,
    private readonly documentService: DocumentService,
    private readonly notificationService: NotificationService,
  ) {}

  private advanceMeetingDate(start: Date, step: number, freq: string): Date {
    if (step === 0) return new Date(start);
    switch (freq) {
      case 'daily':
        return addDays(start, step);
      case 'weekly':
        return addWeeks(start, step);
      case 'bi-weekly':
        return addWeeks(start, step * 2);
      case 'monthly':
        return addMonths(start, step);
      default:
        return addWeeks(start, step);
    }
  }

  async listCycles(organisationId: string) {
    const cycles = await this.db
      .select({
        cycle: schema.njangiCycles,
        fundName: schema.funds.name,
        currency: schema.funds.currency,
      })
      .from(schema.njangiCycles)
      .innerJoin(schema.funds, eq(schema.njangiCycles.fundId, schema.funds.id))
      .where(eq(schema.njangiCycles.organisationId, organisationId))
      .orderBy(desc(schema.njangiCycles.createdAt));

    const [obligations, sessions] = await Promise.all([
      this.db
        .select()
        .from(schema.contributionObligations)
        .where(eq(schema.contributionObligations.organisationId, organisationId)),
      this.db
        .select()
        .from(schema.sessions)
        .where(eq(schema.sessions.organisationId, organisationId)),
    ]);

    return cycles.map(({ cycle, fundName, currency }) => {
      const cycleObls = obligations.filter((o) => o.cycleId === cycle.id);
      const cycleSessions = sessions.filter((s) => s.cycleId === cycle.id);
      const expectedTotalMinor = cycleObls.reduce(
        (acc, o) => acc + parseMoneyToMinorUnits(o.expectedAmount),
        0,
      );
      const collectedTotalMinor = cycleObls.reduce(
        (acc, o) => acc + parseMoneyToMinorUnits(o.paidAmount),
        0,
      );
      const completedSessions = cycleSessions.filter(
        (s) => s.status === 'completed' || s.payoutConfirmed,
      ).length;

      return {
        ...cycle,
        fundName,
        currency,
        totalSessions: cycleSessions.length,
        completedSessions,
        completionPercent:
          cycleSessions.length > 0
            ? Math.round((completedSessions / cycleSessions.length) * 100)
            : 0,
        expectedTotal: formatMinorUnits(expectedTotalMinor),
        collectedTotal: formatMinorUnits(collectedTotalMinor),
      };
    });
  }

  async getCycleDetail(organisationId: string, cycleId: string) {
    const [row] = await this.db
      .select({
        cycle: schema.njangiCycles,
        fundName: schema.funds.name,
        currency: schema.funds.currency,
      })
      .from(schema.njangiCycles)
      .innerJoin(schema.funds, eq(schema.njangiCycles.fundId, schema.funds.id))
      .where(
        and(
          eq(schema.njangiCycles.id, cycleId),
          eq(schema.njangiCycles.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!row) throw new NotFoundException('Njangi cycle not found');

    const [participants, sessions, obligations] = await Promise.all([
      this.db
        .select({
          participant: schema.njangiParticipants,
          memberName: schema.users.name,
          memberEmail: schema.users.email,
          memberCode: schema.members.memberCode,
        })
        .from(schema.njangiParticipants)
        .innerJoin(
          schema.members,
          eq(schema.njangiParticipants.memberId, schema.members.id),
        )
        .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
        .where(eq(schema.njangiParticipants.cycleId, cycleId))
        .orderBy(asc(schema.njangiParticipants.positionOrder)),
      this.db
        .select()
        .from(schema.sessions)
        .where(eq(schema.sessions.cycleId, cycleId))
        .orderBy(asc(schema.sessions.sessionNumber)),
      this.db
        .select({
          obligation: schema.contributionObligations,
          memberName: schema.users.name,
        })
        .from(schema.contributionObligations)
        .innerJoin(
          schema.members,
          eq(schema.contributionObligations.memberId, schema.members.id),
        )
        .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
        .where(eq(schema.contributionObligations.cycleId, cycleId)),
    ]);

    return {
      ...row.cycle,
      fundName: row.fundName,
      currency: row.currency,
      participants: participants.map((p) => ({
        ...p.participant,
        memberName: p.memberName,
        memberEmail: p.memberEmail,
        memberCode: p.memberCode,
      })),
      sessions,
      obligations: obligations.map((o) => ({
        ...o.obligation,
        memberName: o.memberName,
      })),
    };
  }

  async createCycle(
    organisationId: string,
    dto: {
      fundId: string;
      name: string;
      contributionAmount: string | number;
      contributionFrequency?: string;
      meetingFrequency?: string;
      allocationMethod?:
        | 'manual'
        | 'rotational'
        | 'random'
        | 'auction'
        | 'admin_approved';
      gracePeriodDays?: number;
      latePenaltyAmount?: string | number;
      payoutDeductionPercent?: string | number;
      startDate: string;
      participantMemberIds?: string[];
    },
    actor: any,
  ) {
    const [fund] = await this.db
      .select()
      .from(schema.funds)
      .where(
        and(
          eq(schema.funds.id, dto.fundId),
          eq(schema.funds.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!fund) throw new NotFoundException('Fund not found');

    let memberIds = dto.participantMemberIds || [];
    if (memberIds.length === 0) {
      const orgMembers = await this.db
        .select({ id: schema.members.id })
        .from(schema.members)
        .where(
          and(
            eq(schema.members.organisationId, organisationId),
            eq(schema.members.status, 'active'),
          ),
        );
      memberIds = orgMembers.map((m) => m.id);
    }

    if (memberIds.length < 2) {
      throw new BadRequestException(
        'A Njangi cycle requires at least 2 active participants',
      );
    }

    const orderedMembers = [...memberIds];
    if (dto.allocationMethod === 'random') {
      for (let i = orderedMembers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [orderedMembers[i], orderedMembers[j]] = [
          orderedMembers[j],
          orderedMembers[i],
        ];
      }
    }

    const startDate = new Date(dto.startDate || new Date());
    const freq = dto.contributionFrequency || fund.frequency || 'weekly';
    const contributionStr = formatMinorUnits(
      parseMoneyToMinorUnits(dto.contributionAmount),
    );

    return this.db.transaction(async (tx) => {
      const [cycle] = await tx
        .insert(schema.njangiCycles)
        .values({
          organisationId,
          fundId: fund.id,
          name: dto.name.trim(),
          contributionAmount: contributionStr,
          contributionFrequency: freq,
          meetingFrequency: dto.meetingFrequency || freq,
          totalParticipants: orderedMembers.length,
          beneficiariesPerSession: 1,
          allocationMethod: dto.allocationMethod || 'rotational',
          gracePeriodDays: Number(dto.gracePeriodDays ?? 2),
          latePenaltyAmount: String(dto.latePenaltyAmount ?? 0),
          payoutDeductionPercent: String(dto.payoutDeductionPercent ?? 0),
          startDate,
          endDate: this.advanceMeetingDate(
            startDate,
            orderedMembers.length - 1,
            freq,
          ),
          status: 'active',
          isDemo: fund.isDemo,
        })
        .returning();

      await tx.insert(schema.njangiParticipants).values(
        orderedMembers.map((memberId, idx) => ({
          organisationId,
          cycleId: cycle.id,
          memberId,
          positionOrder: idx + 1,
          hasCollected: false,
          status: 'active',
          isDemo: fund.isDemo,
        })),
      );

      const sessionValues = orderedMembers.map((beneficiaryId, idx) => {
        const date = this.advanceMeetingDate(startDate, idx, freq);
        const autoBeneficiary =
          cycle.allocationMethod === 'rotational' ||
          cycle.allocationMethod === 'random'
            ? beneficiaryId
            : null;
        return {
          organisationId,
          cycleId: cycle.id,
          fundId: fund.id,
          sessionNumber: idx + 1,
          code: generateUniqueReference('SES'),
          title: `${cycle.name} - Session #${idx + 1}`,
          date,
          status: (idx === 0 ? 'ongoing' : 'scheduled') as any,
          beneficiaryId: autoBeneficiary,
          isDemo: fund.isDemo,
        };
      });

      const createdSessions = await tx
        .insert(schema.sessions)
        .values(sessionValues)
        .returning();

      const obligationRows: (typeof schema.contributionObligations.$inferInsert)[] =
        [];
      for (const s of createdSessions) {
        for (const memberId of orderedMembers) {
          obligationRows.push({
            organisationId,
            cycleId: cycle.id,
            sessionId: s.id,
            memberId,
            expectedAmount: contributionStr,
            paidAmount: '0',
            penaltyAmount: '0',
            dueDate: s.date,
            status: 'pending',
            isDemo: fund.isDemo,
          });
        }
      }

      if (obligationRows.length > 0) {
        await tx.insert(schema.contributionObligations).values(obligationRows);
      }

      await this.activityService.record(
        {
          organisationId,
          actorUserId: actor?.userId || actor?.sub,
          actorName: actor?.name || 'Admin',
          eventType: 'njangi.cycle_created',
          entityType: 'njangi_cycle',
          entityId: cycle.id,
          summary: `Created Njangi cycle "${cycle.name}" with ${orderedMembers.length} participants`,
          isDemo: fund.isDemo,
        },
        tx as any,
      );

      return this.getCycleDetail(organisationId, cycle.id);
    });
  }

  async assignBeneficiary(
    organisationId: string,
    sessionId: string,
    beneficiaryMemberId: string,
    actor: any,
  ) {
    const [session] = await this.db
      .select()
      .from(schema.sessions)
      .where(
        and(
          eq(schema.sessions.id, sessionId),
          eq(schema.sessions.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!session) throw new NotFoundException('Session not found');
    if (session.payoutConfirmed) {
      throw new BadRequestException(
        'Cannot change beneficiary after payout is confirmed',
      );
    }

    const [updated] = await this.db
      .update(schema.sessions)
      .set({ beneficiaryId: beneficiaryMemberId, updatedAt: new Date() })
      .where(eq(schema.sessions.id, session.id))
      .returning();

    await this.activityService.record({
      organisationId,
      actorUserId: actor?.userId || actor?.sub,
      actorName: actor?.name || 'Admin',
      eventType: 'njangi.beneficiary_assigned',
      entityType: 'session',
      entityId: session.id,
      summary: `Assigned beneficiary to session ${session.title || session.code}`,
      isDemo: session.isDemo,
    });

    return updated;
  }

  async recordSessionContribution(
    organisationId: string,
    sessionId: string,
    dto: {
      memberId?: string;
      amount?: string | number;
      channel?: 'mobile_money' | 'physical_cash' | 'bank_transfer' | 'online_payment';
      notes?: string;
    },
    actor: any,
  ) {
    const memberId =
      actor?.role === 'member' ? actor.memberId : dto.memberId || actor?.memberId;
    if (!memberId) throw new BadRequestException('memberId is required');

    const [session] = await this.db
      .select()
      .from(schema.sessions)
      .where(
        and(
          eq(schema.sessions.id, sessionId),
          eq(schema.sessions.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!session) throw new NotFoundException('Session not found');
    if (!session.fundId) {
      throw new BadRequestException('Session is not linked to a fund');
    }

    const [obligation] = await this.db
      .select()
      .from(schema.contributionObligations)
      .where(
        and(
          eq(schema.contributionObligations.sessionId, session.id),
          eq(schema.contributionObligations.memberId, memberId),
        ),
      )
      .limit(1);

    const amountMinor = parseMoneyToMinorUnits(
      dto.amount ?? obligation?.expectedAmount ?? 0,
    );
    if (amountMinor <= 0) {
      throw new BadRequestException('Contribution amount must be positive');
    }
    const amountStr = formatMinorUnits(amountMinor);
    const channel = dto.channel || 'physical_cash';

    return this.db.transaction(async (tx) => {
      let [account] = await tx
        .select()
        .from(schema.accounts)
        .where(
          and(
            eq(schema.accounts.memberId, memberId),
            eq(schema.accounts.fundId, session.fundId!),
          ),
        )
        .limit(1);

      if (!account) {
        const [createdAcc] = await tx
          .insert(schema.accounts)
          .values({
            organisationId,
            memberId,
            fundId: session.fundId!,
            accountNumber: generateUniqueReference('ACC'),
            status: 'active',
            openingBalance: '0',
            balance: '0',
            isDemo: session.isDemo,
          })
          .returning();
        account = createdAcc;
      }

      const reference = generateUniqueReference('NJG');
      const [createdTx] = await tx
        .insert(schema.transactions)
        .values({
          organisationId,
          reference,
          memberId,
          fundId: session.fundId!,
          accountId: account.id,
          sessionId: session.id,
          amount: amountStr,
          currency: 'XAF',
          type: 'contribution',
          channel: channel as any,
          status: 'completed',
          recordedBy: actor?.userId || actor?.sub || null,
          description: dto.notes || `Njangi contribution for ${session.title || session.code}`,
          isDemo: session.isDemo,
        })
        .returning();

      const newAccBal = parseMoneyToMinorUnits(account.balance) + amountMinor;
      await tx
        .update(schema.accounts)
        .set({ balance: formatMinorUnits(newAccBal), updatedAt: new Date() })
        .where(eq(schema.accounts.id, account.id));

      if (obligation) {
        const totalPaidMinor =
          parseMoneyToMinorUnits(obligation.paidAmount) + amountMinor;
        const expectedMinor =
          parseMoneyToMinorUnits(obligation.expectedAmount) +
          parseMoneyToMinorUnits(obligation.penaltyAmount);
        const newStatus =
          totalPaidMinor >= expectedMinor ? 'paid' : 'partial';

        await tx
          .update(schema.contributionObligations)
          .set({
            paidAmount: formatMinorUnits(totalPaidMinor),
            status: newStatus,
            lastTransactionId: createdTx.id,
            updatedAt: new Date(),
          })
          .where(eq(schema.contributionObligations.id, obligation.id));
      }

      const assetSubType =
        await this.accountingService.getChannelAssetSubType(channel);
      const assetAcc = await this.accountingService.getAccountBySubType(
        organisationId,
        assetSubType,
        tx as any,
      );
      const njangiLiability = await this.accountingService.getAccountBySubType(
        organisationId,
        'njangi_obligations',
        tx as any,
      );

      await this.accountingService.postJournalEntry({
        organisationId,
        sourceType: 'njangi_contribution',
        sourceId: createdTx.id,
        description: `Njangi contribution (${session.title || session.code})`,
        createdBy: actor?.userId || actor?.sub,
        lines: [
          {
            accountId: assetAcc.id,
            debit: amountStr,
            memberId,
            fundId: session.fundId!,
          },
          {
            accountId: njangiLiability.id,
            credit: amountStr,
            memberId,
            fundId: session.fundId!,
          },
        ],
        isDemo: session.isDemo,
        tx: tx as any,
      });

      const receipt = await this.documentService.issueDocument(
        {
          organisationId,
          documentType: 'transaction_receipt',
          entityType: 'transaction',
          entityId: createdTx.id,
          memberId,
          title: `Njangi Contribution Receipt - ${session.title || session.code}`,
          amount: amountStr,
          currency: 'XAF',
          payload: {
            reference,
            sessionCode: session.code,
            amount: amountStr,
            channel,
          },
          issuedBy: actor?.userId || actor?.sub,
          isDemo: session.isDemo,
        },
        tx as any,
      );

      return { transaction: createdTx, receipt };
    });
  }

  async confirmBeneficiaryPayout(
    organisationId: string,
    sessionId: string,
    dto: {
      beneficiaryMemberId?: string;
      channel?: 'mobile_money' | 'physical_cash' | 'bank_transfer';
      amount?: string | number;
      notes?: string;
    },
    actor: any,
  ) {
    const [session] = await this.db
      .select()
      .from(schema.sessions)
      .where(
        and(
          eq(schema.sessions.id, sessionId),
          eq(schema.sessions.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!session) throw new NotFoundException('Session not found');
    if (session.payoutConfirmed) {
      throw new BadRequestException('Payout has already been confirmed for this session');
    }

    const beneficiaryId = dto.beneficiaryMemberId || session.beneficiaryId;
    if (!beneficiaryId) {
      throw new BadRequestException('Beneficiary member must be assigned before payout');
    }

    const [beneficiary] = await this.db
      .select({ member: schema.members, userName: schema.users.name })
      .from(schema.members)
      .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .where(
        and(
          eq(schema.members.id, beneficiaryId),
          eq(schema.members.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!beneficiary) throw new NotFoundException('Beneficiary member not found');

    const obligations = await this.db
      .select()
      .from(schema.contributionObligations)
      .where(eq(schema.contributionObligations.sessionId, session.id));

    const collectedMinor = obligations.reduce(
      (sum, o) => sum + parseMoneyToMinorUnits(o.paidAmount),
      0,
    );
    const payoutMinor = dto.amount
      ? parseMoneyToMinorUnits(dto.amount)
      : collectedMinor;

    if (payoutMinor <= 0) {
      throw new BadRequestException(
        'Cannot confirm zero payout. Collect contributions or specify payout amount.',
      );
    }
    const payoutStr = formatMinorUnits(payoutMinor);
    const channel = dto.channel || 'physical_cash';

    return this.db.transaction(async (tx) => {
      const reference = generateUniqueReference('PAY');
      const [payoutTx] = await tx
        .insert(schema.transactions)
        .values({
          organisationId,
          reference,
          memberId: beneficiaryId,
          fundId: session.fundId!,
          sessionId: session.id,
          amount: payoutStr,
          currency: 'XAF',
          type: 'payout',
          channel: channel as any,
          status: 'completed',
          recordedBy: actor?.userId || actor?.sub || null,
          approvedBy: actor?.userId || actor?.sub || null,
          approvedAt: new Date(),
          description:
            dto.notes ||
            `Njangi beneficiary payout to ${beneficiary.userName} (${session.title || session.code})`,
          isDemo: session.isDemo,
        })
        .returning();

      await tx
        .update(schema.sessions)
        .set({
          beneficiaryId,
          payoutConfirmed: true,
          payoutAmount: payoutStr,
          payoutTransactionId: payoutTx.id,
          payoutConfirmedAt: new Date(),
          status: 'completed',
          updatedAt: new Date(),
        })
        .where(eq(schema.sessions.id, session.id));

      if (session.cycleId) {
        await tx
          .update(schema.njangiParticipants)
          .set({
            hasCollected: true,
            collectedSessionId: session.id,
            collectedAmount: payoutStr,
            collectedAt: new Date(),
          })
          .where(
            and(
              eq(schema.njangiParticipants.cycleId, session.cycleId),
              eq(schema.njangiParticipants.memberId, beneficiaryId),
            ),
          );
      }

      const njangiLiability = await this.accountingService.getAccountBySubType(
        organisationId,
        'njangi_obligations',
        tx as any,
      );
      const assetSubType =
        await this.accountingService.getChannelAssetSubType(channel);
      const assetAcc = await this.accountingService.getAccountBySubType(
        organisationId,
        assetSubType,
        tx as any,
      );

      await this.accountingService.postJournalEntry({
        organisationId,
        sourceType: 'njangi_payout',
        sourceId: payoutTx.id,
        description: `Njangi payout to ${beneficiary.userName} (${session.title || session.code})`,
        createdBy: actor?.userId || actor?.sub,
        approvedBy: actor?.userId || actor?.sub,
        lines: [
          {
            accountId: njangiLiability.id,
            debit: payoutStr,
            memberId: beneficiaryId,
            fundId: session.fundId || undefined,
          },
          {
            accountId: assetAcc.id,
            credit: payoutStr,
            memberId: beneficiaryId,
            fundId: session.fundId || undefined,
          },
        ],
        isDemo: session.isDemo,
        tx: tx as any,
      });

      await this.activityService.record(
        {
          organisationId,
          actorUserId: actor?.userId || actor?.sub,
          actorName: actor?.name || 'Admin',
          eventType: 'njangi.payout_confirmed',
          entityType: 'session',
          entityId: session.id,
          summary: `Confirmed Njangi payout of ${payoutStr} XAF to ${beneficiary.userName}`,
          isDemo: session.isDemo,
        },
        tx as any,
      );

      await this.notificationService.create({
        userId: beneficiary.member.userId,
        organisationId,
        title: 'Njangi Payout Confirmed',
        message: `Your Njangi payout of ${payoutStr} XAF (${reference}) has been disbursed.`,
        type: 'disbursement',
      });

      return payoutTx;
    });
  }
}
