import { Injectable, Inject } from '@nestjs/common';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../core/db/schemas';
import { BaseRepository } from '../../core/repositories/base.repository';
import { eq, and } from 'drizzle-orm';

@Injectable()
export class AccountRepository extends BaseRepository<
  typeof schema.accounts.$inferSelect,
  typeof schema
> {
  constructor(@Inject(DRIZZLE_PROVIDER) db: NodePgDatabase<typeof schema>) {
    super(db, schema.accounts);
  }

  async findMemberAccounts(memberId: string) {
    return this.db
      .select({
        id: schema.accounts.id,
        accountNumber: schema.accounts.accountNumber,
        balance: schema.accounts.balance,
        fundId: schema.accounts.fundId,
        memberId: schema.accounts.memberId,
        targetAmount: schema.accounts.targetAmount,
        fundName: schema.funds.name,
      })
      .from(schema.accounts)
      .innerJoin(schema.funds, eq(schema.accounts.fundId, schema.funds.id))
      .where(eq(schema.accounts.memberId, memberId));
  }

  async findByAccountNumber(accountNumber: string) {
    const result = await this.db
      .select({
        id: schema.accounts.id,
        accountNumber: schema.accounts.accountNumber,
        balance: schema.accounts.balance,
        fundId: schema.accounts.fundId,
        fundName: schema.funds.name,
        memberId: schema.accounts.memberId,
        memberName: schema.users.name,
        memberAlias: schema.members.alias,
      })
      .from(schema.accounts)
      .innerJoin(schema.funds, eq(schema.accounts.fundId, schema.funds.id))
      .innerJoin(
        schema.members,
        eq(schema.accounts.memberId, schema.members.id),
      )
      .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .where(eq(schema.accounts.accountNumber, accountNumber));
    return result[0] || null;
  }

  async findAccount(memberId: string, fundId: string) {
    const result = await this.db
      .select()
      .from(schema.accounts)
      .where(
        and(
          eq(schema.accounts.memberId, memberId),
          eq(schema.accounts.fundId, fundId),
        ),
      );
    return result[0] || null;
  }

  // Override create to auto-generate account number
  async create(data: typeof schema.accounts.$inferInsert) {
    if (!data.accountNumber) {
      data.accountNumber = await this.generateUniqueAccountNumber();
    }
    return super.create(data);
  }

  async createMany(data: (typeof schema.accounts.$inferInsert)[]) {
    for (const account of data) {
      if (!account.accountNumber) {
        account.accountNumber = await this.generateUniqueAccountNumber();
      }
    }
    return this.db.insert(schema.accounts).values(data).returning();
  }

  private async generateUniqueAccountNumber(): Promise<string> {
    const prefix = 'NJ'; // Njangi
    const randomPart = Math.floor(
      10000000 + Math.random() * 90000000,
    ).toString(); // 8 digits
    const accountNumber = `${prefix}${randomPart}`;

    // Check for collision
    const existing = await this.findByAccountNumber(accountNumber);
    if (existing) {
      return this.generateUniqueAccountNumber(); // Retry
    }

    return accountNumber;
  }
}
