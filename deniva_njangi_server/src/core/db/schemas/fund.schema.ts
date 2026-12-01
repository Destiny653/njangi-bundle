import {
  pgTable,
  uuid,
  text,
  timestamp,
  pgEnum,
  numeric,
  boolean,
  integer,
  jsonb,
} from 'drizzle-orm/pg-core';
import { organisations } from './organisation.schema';

export const fundTypeEnum = pgEnum('fund_type', [
  'njangi_rotating',
  'social_savings',
  'voluntary_savings',
  'target_savings',
  'fixed_savings',
  'emergency_fund',
  'investment_fund',
  'welfare_fund',
  'loan_pool',
  'penalty_fine',
  'project_fund',
  'admin_fee',
]);

export const funds = pgTable('funds', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  name: text('name').notNull(),
  description: text('description'),
  type: fundTypeEnum('type').default('social_savings').notNull(),
  currency: text('currency').default('XAF').notNull(),

  amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
  minContribution: numeric('min_contribution', { precision: 14, scale: 2 }),
  maxContribution: numeric('max_contribution', { precision: 14, scale: 2 }),
  targetAmount: numeric('target_amount', { precision: 14, scale: 2 }),
  frequency: text('frequency').default('weekly').notNull(),
  isMandatory: boolean('is_mandatory').default(false).notNull(),
  allowWithdrawals: boolean('allow_withdrawals').default(true).notNull(),
  requiresWithdrawalApproval: boolean('requires_withdrawal_approval')
    .default(true)
    .notNull(),
  minDurationDays: integer('min_duration_days').default(0).notNull(),
  interestRate: numeric('interest_rate', { precision: 6, scale: 3 }).default('0'),
  latePenaltyAmount: numeric('late_penalty_amount', { precision: 14, scale: 2 }).default('0'),
  maturityDate: timestamp('maturity_date'),
  status: text('status').default('active').notNull(),
  config: jsonb('config').$type<Record<string, unknown>>(),
  isDemo: boolean('is_demo').default(false).notNull(),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
