import {
  pgTable,
  uuid,
  text,
  timestamp,
  numeric,
  pgEnum,
  jsonb,
} from 'drizzle-orm/pg-core';
import { members } from './member.schema';
import { funds } from './fund.schema';
import { accounts } from './accounts.schema';
import { sessions } from './session.schema';

export const transactionTypeEnum = pgEnum('transaction_type', [
  'contribution', // Member paying in
  'deposit', // Member depositing into their account
  'benefit', // Member receiving the "pot"
  'withdrawal', // Member taking out of social fund
  'fine', // Penalty
  'payout', // Administrative payout
]);

export const transactionStatusEnum = pgEnum('transaction_status', [
  'pending',
  'completed',
  'failed',
  'reversed',
]);

export const transactionChannelEnum = pgEnum('transaction_channel', [
  'mobile_money',
  'physical_cash',
]);

export const transactions = pgTable('transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  memberId: uuid('member_id')
    .references(() => members.id)
    .notNull(),
  fundId: uuid('fund_id')
    .references(() => funds.id)
    .notNull(),
  accountId: uuid('account_id').references(() => accounts.id),
  sessionId: uuid('session_id').references(() => sessions.id),

  amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
  type: transactionTypeEnum('type').notNull(),
  channel: transactionChannelEnum('channel').default('physical_cash').notNull(),
  status: transactionStatusEnum('status').default('completed').notNull(),

  description: text('description'),
  metadata: jsonb('metadata'), // Any extra info like receipt numbers

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
