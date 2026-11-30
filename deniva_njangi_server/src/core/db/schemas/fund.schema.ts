import {
  pgTable,
  uuid,
  text,
  timestamp,
  pgEnum,
  numeric,
} from 'drizzle-orm/pg-core';
import { organisations } from './organisation.schema';

export const fundTypeEnum = pgEnum('fund_type', [
  'njangi_rotating',
  'social_savings',
  'penalty_fine',
  'project_fund',
]);

export const funds = pgTable('funds', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  name: text('name').notNull(),
  description: text('description'),

  amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
