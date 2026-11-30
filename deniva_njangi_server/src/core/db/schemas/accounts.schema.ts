import { pgTable, uuid, numeric, timestamp, text } from 'drizzle-orm/pg-core';
import { members } from './member.schema';
import { funds } from './fund.schema';

export const accounts = pgTable('accounts', {
  id: uuid('id').defaultRandom().primaryKey(),
  memberId: uuid('member_id')
    .references(() => members.id)
    .notNull(),
  fundId: uuid('fund_id')
    .references(() => funds.id)
    .notNull(),
  accountNumber: text('account_number').unique().notNull(),
  balance: numeric('balance', { precision: 12, scale: 2 })
    .default('0')
    .notNull(),
  targetAmount: numeric('target_amount', { precision: 12, scale: 2 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
