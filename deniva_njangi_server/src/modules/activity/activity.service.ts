import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';

@Injectable()
export class ActivityService {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async record(
    params: {
      organisationId: string;
      actorUserId?: string | null;
      actorMemberId?: string | null;
      actorName?: string | null;
      eventType: string;
      entityType: string;
      entityId?: string | null;
      summary: string;
      details?: Record<string, unknown>;
      isDemo?: boolean;
    },
    tx?: NodePgDatabase<typeof schema>,
  ) {
    const executor = tx || this.db;
    const [created] = await executor
      .insert(schema.activityLogs)
      .values({
        organisationId: params.organisationId,
        actorUserId: params.actorUserId || null,
        actorMemberId: params.actorMemberId || null,
        actorName: params.actorName || null,
        eventType: params.eventType,
        entityType: params.entityType,
        entityId: params.entityId || null,
        summary: params.summary,
        details: params.details || null,
        isDemo: Boolean(params.isDemo),
      })
      .returning();
    return created;
  }

  async list(
    organisationId: string,
    query?: {
      entityType?: string;
      eventType?: string;
      search?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const page = Math.max(1, Number(query?.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query?.limit || 25)));
    const offset = (page - 1) * limit;

    const filters = [eq(schema.activityLogs.organisationId, organisationId)];
    if (query?.entityType) {
      filters.push(eq(schema.activityLogs.entityType, query.entityType));
    }
    if (query?.eventType) {
      filters.push(eq(schema.activityLogs.eventType, query.eventType));
    }
    if (query?.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      filters.push(
        or(
          ilike(schema.activityLogs.summary, term),
          ilike(schema.activityLogs.actorName, term),
          ilike(schema.activityLogs.eventType, term),
        )!,
      );
    }

    const where = and(...filters);
    const [data, totalRows] = await Promise.all([
      this.db
        .select()
        .from(schema.activityLogs)
        .where(where)
        .orderBy(desc(schema.activityLogs.createdAt))
        .limit(limit)
        .offset(offset),
      this.db.select({ total: count() }).from(schema.activityLogs).where(where),
    ]);

    const total = Number(totalRows[0]?.total ?? 0);
    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async globalSearch(organisationId: string, q: string) {
    const clean = q?.trim();
    if (!clean) {
      return {
        members: [],
        funds: [],
        accounts: [],
        transactions: [],
        loans: [],
        sessions: [],
        documents: [],
      };
    }
    const term = `%${clean}%`;

    const [members, funds, accounts, transactions, loans, sessions, documents] =
      await Promise.all([
        this.db
          .select({
            id: schema.members.id,
            role: schema.members.role,
            alias: schema.members.alias,
            memberCode: schema.members.memberCode,
            name: schema.users.name,
            email: schema.users.email,
          })
          .from(schema.members)
          .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
          .where(
            and(
              eq(schema.members.organisationId, organisationId),
              or(
                ilike(schema.users.name, term),
                ilike(schema.users.email, term),
                ilike(schema.members.alias, term),
                ilike(schema.members.memberCode, term),
              ),
            ),
          )
          .limit(6),
        this.db
          .select({
            id: schema.funds.id,
            name: schema.funds.name,
            type: schema.funds.type,
            amount: schema.funds.amount,
          })
          .from(schema.funds)
          .where(
            and(
              eq(schema.funds.organisationId, organisationId),
              ilike(schema.funds.name, term),
            ),
          )
          .limit(6),
        this.db
          .select({
            id: schema.accounts.id,
            accountNumber: schema.accounts.accountNumber,
            balance: schema.accounts.balance,
            memberId: schema.accounts.memberId,
            fundId: schema.accounts.fundId,
          })
          .from(schema.accounts)
          .where(
            and(
              eq(schema.accounts.organisationId, organisationId),
              ilike(schema.accounts.accountNumber, term),
            ),
          )
          .limit(6),
        this.db
          .select({
            id: schema.transactions.id,
            reference: schema.transactions.reference,
            amount: schema.transactions.amount,
            type: schema.transactions.type,
            status: schema.transactions.status,
            description: schema.transactions.description,
          })
          .from(schema.transactions)
          .where(
            and(
              eq(schema.transactions.organisationId, organisationId),
              or(
                ilike(schema.transactions.reference, term),
                ilike(schema.transactions.description, term),
              ),
            ),
          )
          .limit(6),
        this.db
          .select({
            id: schema.loans.id,
            loanNumber: schema.loans.loanNumber,
            principalAmount: schema.loans.principalAmount,
            status: schema.loans.status,
          })
          .from(schema.loans)
          .where(
            and(
              eq(schema.loans.organisationId, organisationId),
              or(
                ilike(schema.loans.loanNumber, term),
                ilike(schema.loans.purpose, term),
              ),
            ),
          )
          .limit(6),
        this.db
          .select({
            id: schema.sessions.id,
            code: schema.sessions.code,
            title: schema.sessions.title,
            status: schema.sessions.status,
          })
          .from(schema.sessions)
          .where(
            and(
              eq(schema.sessions.organisationId, organisationId),
              or(
                ilike(schema.sessions.code, term),
                ilike(schema.sessions.title, term),
              ),
            ),
          )
          .limit(6),
        this.db
          .select({
            id: schema.documentRecords.id,
            documentNumber: schema.documentRecords.documentNumber,
            title: schema.documentRecords.title,
            documentType: schema.documentRecords.documentType,
          })
          .from(schema.documentRecords)
          .where(
            and(
              eq(schema.documentRecords.organisationId, organisationId),
              or(
                ilike(schema.documentRecords.documentNumber, term),
                ilike(schema.documentRecords.title, term),
              ),
            ),
          )
          .limit(6),
      ]);

    return { members, funds, accounts, transactions, loans, sessions, documents };
  }
}
