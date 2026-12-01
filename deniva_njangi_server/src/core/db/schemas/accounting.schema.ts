import {
  pgTable,
  uuid,
  text,
  timestamp,
  numeric,
  boolean,
  pgEnum,
  jsonb,
} from 'drizzle-orm/pg-core';
import { organisations } from './organisation.schema';
import { users } from './user.schema';

export const accountCategoryEnum = pgEnum('coa_category', [
  'asset',
  'liability',
  'equity',
  'income',
  'expense',
]);

export const chartOfAccounts = pgTable('chart_of_accounts', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  category: accountCategoryEnum('category').notNull(),
  subType: text('sub_type').notNull(), // e.g., cash, bank, mobile_money, loan_principal_receivable, member_savings, njangi_payable
  normalBalance: text('normal_balance').notNull(), // debit | credit
  isSystem: boolean('is_system').default(true).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  description: text('description'),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const financialPeriods = pgTable('financial_periods', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  name: text('name').notNull(), // e.g., "2026-11" or "FY 2026"
  periodType: text('period_type').default('monthly').notNull(), // daily | monthly | quarterly | annual
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date').notNull(),
  status: text('status').default('open').notNull(), // open | closed | reopened
  closedBy: uuid('closed_by').references(() => users.id),
  closedAt: timestamp('closed_at'),
  reopenedBy: uuid('reopened_by').references(() => users.id),
  reopenedAt: timestamp('reopened_at'),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const journalEntries = pgTable('journal_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  periodId: uuid('period_id').references(() => financialPeriods.id),
  reference: text('reference').unique().notNull(),
  sourceType: text('source_type').notNull(), // transaction | loan_disbursement | loan_repayment | njangi_payout | adjustment | reversal
  sourceId: uuid('source_id'),
  transactionDate: timestamp('transaction_date').defaultNow().notNull(),
  postingDate: timestamp('posting_date').defaultNow().notNull(),
  description: text('description').notNull(),
  totalDebit: numeric('total_debit', { precision: 14, scale: 2 }).notNull(),
  totalCredit: numeric('total_credit', { precision: 14, scale: 2 }).notNull(),
  status: text('status').default('posted').notNull(), // posted | reversed
  reversalOfId: uuid('reversal_of_id'),
  createdBy: uuid('created_by').references(() => users.id),
  approvedBy: uuid('approved_by').references(() => users.id),
  metadata: jsonb('metadata').$type<Record<string, unknown>>(),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const journalEntryLines = pgTable('journal_entry_lines', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  journalEntryId: uuid('journal_entry_id')
    .references(() => journalEntries.id)
    .notNull(),
  accountId: uuid('account_id')
    .references(() => chartOfAccounts.id)
    .notNull(),
  memberId: uuid('member_id'),
  fundId: uuid('fund_id'),
  debit: numeric('debit', { precision: 14, scale: 2 }).default('0').notNull(),
  credit: numeric('credit', { precision: 14, scale: 2 }).default('0').notNull(),
  description: text('description'),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
