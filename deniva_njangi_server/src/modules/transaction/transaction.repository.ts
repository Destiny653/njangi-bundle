import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../core/db/schemas';
import { BaseRepository } from '../../core/repositories/base.repository';
import { TransactionQueryDto } from './dto/transaction-query.dto';
import { eq, and, desc, count, SQL } from 'drizzle-orm';

@Injectable()
export class TransactionRepository extends BaseRepository<
  typeof schema.transactions.$inferSelect,
  typeof schema
> {
  constructor(@Inject(DRIZZLE_PROVIDER) db: NodePgDatabase<typeof schema>) {
    super(db, schema.transactions);
  }

  async findAll(query?: TransactionQueryDto & { organisationId?: string }) {
    if (!query) {
      return super.findAll();
    }

    const conditions: SQL<unknown>[] = [];
    if (query.organisationId) {
      conditions.push(eq(schema.transactions.organisationId, query.organisationId));
    }
    if (query.memberId) {
      conditions.push(eq(schema.transactions.memberId, query.memberId));
    }
    if (query.fundId) {
      conditions.push(eq(schema.transactions.fundId, query.fundId));
    }
    if (query.type) {
      conditions.push(eq(schema.transactions.type, query.type));
    }
    if (query.status) {
      conditions.push(eq(schema.transactions.status, query.status));
    }
    if (query.channel) {
      conditions.push(eq(schema.transactions.channel, query.channel));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const page = query.page ? Math.max(1, parseInt(query.page, 10)) : 1;
    const limit = query.limit ? Math.min(200, Math.max(1, parseInt(query.limit, 10))) : 50;
    const offset = (page - 1) * limit;

    const rows = await this.db
      .select({
        tx: schema.transactions,
        memberName: schema.users.name,
        fundName: schema.funds.name,
      })
      .from(schema.transactions)
      .leftJoin(schema.members, eq(schema.transactions.memberId, schema.members.id))
      .leftJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .leftJoin(schema.funds, eq(schema.transactions.fundId, schema.funds.id))
      .where(whereClause)
      .orderBy(desc(schema.transactions.createdAt))
      .limit(limit)
      .offset(offset);

    if (query.page && query.limit) {
      const [totalRow] = await this.db
        .select({ total: count() })
        .from(schema.transactions)
        .where(whereClause);
      const total = Number(totalRow?.total ?? 0);
      return {
        data: rows.map((r) => ({
          ...r.tx,
          memberName: r.memberName || undefined,
          fundName: r.fundName || undefined,
        })),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      } as any;
    }

    return rows.map((r) => ({
      ...r.tx,
      memberName: r.memberName || undefined,
      fundName: r.fundName || undefined,
    }));
  }

  async findBySession(sessionId: string) {
    return this.db
      .select({
        id: schema.transactions.id,
        reference: schema.transactions.reference,
        amount: schema.transactions.amount,
        type: schema.transactions.type,
        channel: schema.transactions.channel,
        status: schema.transactions.status,
        createdAt: schema.transactions.createdAt,
        member: {
          id: schema.members.id,
          alias: schema.members.alias,
          name: schema.users.name,
        },
      })
      .from(schema.transactions)
      .innerJoin(
        schema.members,
        eq(schema.transactions.memberId, schema.members.id),
      )
      .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .where(eq(schema.transactions.sessionId, sessionId))
      .orderBy(desc(schema.transactions.createdAt));
  }

  async createMany(data: (typeof schema.transactions.$inferInsert)[]) {
    return this.db.insert(schema.transactions).values(data).returning();
  }
}
