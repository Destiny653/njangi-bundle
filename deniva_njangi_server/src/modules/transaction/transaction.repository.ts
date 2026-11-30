import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../core/db/schemas';
import { BaseRepository } from '../../core/repositories/base.repository';
import { TransactionQueryDto } from './dto/transaction-query.dto';
import { eq, and, SQL } from 'drizzle-orm';

@Injectable()
export class TransactionRepository extends BaseRepository<
  typeof schema.transactions.$inferSelect,
  typeof schema
> {
  constructor(@Inject(DRIZZLE_PROVIDER) db: NodePgDatabase<typeof schema>) {
    super(db, schema.transactions);
  }

  async findAll(query?: TransactionQueryDto) {
    if (!query) {
      return super.findAll();
    }

    // Build where conditions
    const conditions: SQL<unknown>[] = [];
    if (query.memberId)
      conditions.push(eq(schema.transactions.memberId, query.memberId));
    if (query.fundId)
      conditions.push(eq(schema.transactions.fundId, query.fundId));
    if (query.type) conditions.push(eq(schema.transactions.type, query.type));
    if (query.status)
      conditions.push(eq(schema.transactions.status, query.status));
    if (query.channel)
      conditions.push(eq(schema.transactions.channel, query.channel));

    let queryBuilder = this.db.select().from(schema.transactions).$dynamic();

    if (conditions.length > 0) {
      queryBuilder = queryBuilder.where(and(...conditions));
    }

    if (query.page && query.limit) {
      const page = parseInt(query.page);
      const limit = parseInt(query.limit);
      const offset = (page - 1) * limit;
      queryBuilder = queryBuilder.limit(limit).offset(offset);
    }

    return queryBuilder;
  }

  async findBySession(sessionId: string) {
    return this.db
      .select({
        id: schema.transactions.id,
        amount: schema.transactions.amount,
        type: schema.transactions.type,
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
      .where(eq(schema.transactions.sessionId, sessionId));
  }

  async createMany(data: (typeof schema.transactions.$inferInsert)[]) {
    return this.db.insert(schema.transactions).values(data).returning();
  }
}
