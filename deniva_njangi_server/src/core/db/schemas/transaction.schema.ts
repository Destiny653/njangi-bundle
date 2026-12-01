import {
  pgTable,
  uuid,
  text,
  timestamp,
  numeric,
  pgEnum,
  jsonb,
  boolean,
} from 'drizzle-orm/pg-core';
import { members } from './member.schema';
import { funds } from './fund.schema';
import { accounts } from './accounts.schema';
import { sessions } from './session.schema';
import { organisations } from './organisation.schema';
import { users } from './user.schema';

export const transactionTypeEnum = pgEnum('transaction_type', [
  'contribution',
  'deposit',
  'benefit',
  'withdrawal',
  'fine',
  'payout',
  'loan_disbursement',
  'loan_repayment',
  'transfer',
  'fee',
  'penalty',
  'adjustment',
  'refund',
  'reversal',
  'interest',
  'expense',
]);

export const transactionStatusEnum = pgEnum('transaction_status', [
  'pending',
  'processing',
  'completed',
  'failed',
  'reversed',
  'cancelled',
]);

export const transactionChannelEnum = pgEnum('transaction_channel', [
  'mobile_money',
  'physical_cash',
  'bank_transfer',
  'online_payment',
  'internal_transfer',
  'card',
  'cheque',
  'other',
]);

export const transactions = pgTable('transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id').references(() => organisations.id),
  reference: text('reference').unique(),
  memberId: uuid('member_id')
    .references(() => members.id)
    .notNull(),
  fundId: uuid('fund_id')
    .references(() => funds.id)
    .notNull(),
  accountId: uuid('account_id').references(() => accounts.id),
  destinationAccountId: uuid('destination_account_id').references(
    () => accounts.id,
  ),
  sessionId: uuid('session_id').references(() => sessions.id),
  loanId: uuid('loan_id'),

  amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
  currency: text('currency').default('XAF').notNull(),
  type: transactionTypeEnum('type').notNull(),
  channel: transactionChannelEnum('channel').default('physical_cash').notNull(),
  status: transactionStatusEnum('status').default('completed').notNull(),

  idempotencyKey: text('idempotency_key'),
  recordedBy: uuid('recorded_by').references(() => users.id),
  approvedBy: uuid('approved_by').references(() => users.id),
  approvedAt: timestamp('approved_at'),
  reversedTransactionId: uuid('reversed_transaction_id'),

  description: text('description'),
  metadata: jsonb('metadata').$type<Record<string, unknown>>(),
  isDemo: boolean('is_demo').default(false).notNull(),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
