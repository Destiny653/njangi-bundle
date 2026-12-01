import {
  pgTable,
  uuid,
  text,
  timestamp,
  numeric,
  integer,
  boolean,
  jsonb,
} from 'drizzle-orm/pg-core';
import { organisations } from './organisation.schema';
import { users } from './user.schema';

export const subscriptionPlans = pgTable('subscription_plans', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').unique().notNull(), // free | basic | professional | enterprise | custom
  name: text('name').notNull(),
  description: text('description'),
  monthlyPrice: numeric('monthly_price', { precision: 12, scale: 2 })
    .default('0')
    .notNull(),
  annualPrice: numeric('annual_price', { precision: 12, scale: 2 })
    .default('0')
    .notNull(),
  currency: text('currency').default('XAF').notNull(),
  maxMembers: integer('max_members'),
  maxAdmins: integer('max_admins'),
  maxFunds: integer('max_funds'),
  maxProducts: integer('max_products'),
  storageLimitMb: integer('storage_limit_mb').default(500).notNull(),
  monthlyReportLimit: integer('monthly_report_limit'),
  features: jsonb('features').$type<string[]>().default([]).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const organisationSubscriptions = pgTable('organisation_subscriptions', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  planId: uuid('plan_id')
    .references(() => subscriptionPlans.id)
    .notNull(),
  status: text('status').default('active').notNull(), // trial | active | past_due | suspended | cancelled | expired
  billingCycle: text('billing_cycle').default('monthly').notNull(), // monthly | annual
  amount: numeric('amount', { precision: 12, scale: 2 }).default('0').notNull(),
  currency: text('currency').default('XAF').notNull(),
  trialEndsAt: timestamp('trial_ends_at'),
  currentPeriodStart: timestamp('current_period_start').defaultNow().notNull(),
  currentPeriodEnd: timestamp('current_period_end').notNull(),
  gracePeriodEndsAt: timestamp('grace_period_ends_at'),
  lastInvoiceNumber: text('last_invoice_number'),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const supportTickets = pgTable('support_tickets', {
  id: uuid('id').defaultRandom().primaryKey(),
  ticketNumber: text('ticket_number').unique().notNull(),
  organisationId: uuid('organisation_id').references(() => organisations.id),
  submittedByUserId: uuid('submitted_by_user_id').references(() => users.id),
  assignedToUserId: uuid('assigned_to_user_id').references(() => users.id),
  subject: text('subject').notNull(),
  description: text('description').notNull(),
  category: text('category').default('general').notNull(), // billing | technical | compliance | account | general
  priority: text('priority').default('medium').notNull(), // low | medium | high | urgent
  status: text('status').default('open').notNull(), // open | in_progress | resolved | closed
  resolutionNotes: text('resolution_notes'),
  resolvedAt: timestamp('resolved_at'),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const backgroundJobRuns = pgTable('background_job_runs', {
  id: uuid('id').defaultRandom().primaryKey(),
  jobName: text('job_name').notNull(),
  idempotencyKey: text('idempotency_key').unique().notNull(),
  organisationId: uuid('organisation_id').references(() => organisations.id),
  status: text('status').default('completed').notNull(), // running | completed | failed
  recordsProcessed: integer('records_processed').default(0).notNull(),
  details: jsonb('details').$type<Record<string, unknown>>(),
  errorMessage: text('error_message'),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  finishedAt: timestamp('finished_at'),
});

export const platformSettings = pgTable('platform_settings', {
  id: uuid('id').defaultRandom().primaryKey(),
  key: text('key').unique().notNull(),
  value: jsonb('value').$type<Record<string, unknown>>().notNull(),
  updatedBy: uuid('updated_by').references(() => users.id),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
