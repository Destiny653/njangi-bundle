import {
  pgTable,
  uuid,
  timestamp,
  text,
  pgEnum,
  numeric,
  boolean,
  integer,
} from 'drizzle-orm/pg-core';
import { organisations } from './organisation.schema';
import { members } from './member.schema';

export const sessionStatusEnum = pgEnum('session_status', [
  'scheduled',
  'ongoing',
  'completed',
  'cancelled',
]);

export const sessions = pgTable('sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  cycleId: uuid('cycle_id'),
  fundId: uuid('fund_id'),
  sessionNumber: integer('session_number').default(1).notNull(),
  code: text('code').unique().notNull(),
  title: text('title'),
  date: timestamp('date').notNull(),
  status: sessionStatusEnum('status').default('scheduled').notNull(),
  beneficiaryId: uuid('beneficiary_id').references(() => members.id),
  payoutConfirmed: boolean('payout_confirmed').default(false).notNull(),
  payoutAmount: numeric('payout_amount', { precision: 14, scale: 2 }),
  payoutTransactionId: uuid('payout_transaction_id'),
  payoutConfirmedAt: timestamp('payout_confirmed_at'),
  notes: text('notes'),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
