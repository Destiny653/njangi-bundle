import {
  pgTable,
  uuid,
  numeric,
  timestamp,
  text,
  boolean,
} from 'drizzle-orm/pg-core';
import { members } from './member.schema';
import { funds } from './fund.schema';
import { organisations } from './organisation.schema';

export const accounts = pgTable('accounts', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id').references(() => organisations.id),
  memberId: uuid('member_id')
    .references(() => members.id)
    .notNull(),
  fundId: uuid('fund_id')
    .references(() => funds.id)
    .notNull(),
  accountNumber: text('account_number').unique().notNull(),
  status: text('status').default('active').notNull(), // active | frozen | closed | matured
  openingBalance: numeric('opening_balance', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  balance: numeric('balance', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  interestEarned: numeric('interest_earned', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  targetAmount: numeric('target_amount', { precision: 14, scale: 2 }),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
