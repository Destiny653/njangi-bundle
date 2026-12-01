import {
  pgTable,
  uuid,
  text,
  timestamp,
  numeric,
  integer,
  boolean,
  pgEnum,
  jsonb,
} from 'drizzle-orm/pg-core';
import { organisations } from './organisation.schema';
import { funds } from './fund.schema';
import { members } from './member.schema';
import { sessions } from './session.schema';

export const njangiCycleStatusEnum = pgEnum('njangi_cycle_status', [
  'draft',
  'scheduled',
  'active',
  'paused',
  'completed',
  'cancelled',
]);

export const beneficiaryMethodEnum = pgEnum('beneficiary_allocation_method', [
  'manual',
  'rotational',
  'random',
  'auction',
  'admin_approved',
]);

export const njangiCycles = pgTable('njangi_cycles', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  fundId: uuid('fund_id')
    .references(() => funds.id)
    .notNull(),
  name: text('name').notNull(),
  contributionAmount: numeric('contribution_amount', {
    precision: 14,
    scale: 2,
  }).notNull(),
  contributionFrequency: text('contribution_frequency')
    .default('weekly')
    .notNull(),
  meetingFrequency: text('meeting_frequency').default('weekly').notNull(),
  totalParticipants: integer('total_participants').notNull(),
  beneficiariesPerSession: integer('beneficiaries_per_session')
    .default(1)
    .notNull(),
  allocationMethod: beneficiaryMethodEnum('allocation_method')
    .default('rotational')
    .notNull(),
  gracePeriodDays: integer('grace_period_days').default(2).notNull(),
  latePenaltyAmount: numeric('late_penalty_amount', {
    precision: 14,
    scale: 2,
  })
    .default('0')
    .notNull(),
  payoutDeductionPercent: numeric('payout_deduction_percent', {
    precision: 5,
    scale: 2,
  })
    .default('0')
    .notNull(),
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date'),
  status: njangiCycleStatusEnum('status').default('active').notNull(),
  rules: jsonb('rules').$type<Record<string, unknown>>(),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const njangiParticipants = pgTable('njangi_participants', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  cycleId: uuid('cycle_id')
    .references(() => njangiCycles.id)
    .notNull(),
  memberId: uuid('member_id')
    .references(() => members.id)
    .notNull(),
  positionOrder: integer('position_order').notNull(),
  hasCollected: boolean('has_collected').default(false).notNull(),
  collectedSessionId: uuid('collected_session_id').references(() => sessions.id),
  collectedAmount: numeric('collected_amount', { precision: 14, scale: 2 }),
  collectedAt: timestamp('collected_at'),
  status: text('status').default('active').notNull(), // active | replaced | defaulted
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contributionObligations = pgTable('contribution_obligations', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  cycleId: uuid('cycle_id')
    .references(() => njangiCycles.id)
    .notNull(),
  sessionId: uuid('session_id')
    .references(() => sessions.id)
    .notNull(),
  memberId: uuid('member_id')
    .references(() => members.id)
    .notNull(),
  expectedAmount: numeric('expected_amount', {
    precision: 14,
    scale: 2,
  }).notNull(),
  paidAmount: numeric('paid_amount', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  penaltyAmount: numeric('penalty_amount', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  dueDate: timestamp('due_date').notNull(),
  status: text('status').default('pending').notNull(), // pending | partial | paid | overdue | waived
  lastTransactionId: uuid('last_transaction_id'),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
