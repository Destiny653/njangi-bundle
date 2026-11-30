import { pgTable, uuid, text, timestamp, numeric } from 'drizzle-orm/pg-core';
import { organisations } from './organisation.schema';

export const disbursementFormulas = pgTable('disbursement_formulas', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  name: text('name').notNull(),
  expression: text('expression').notNull(),
  description: text('description'),
  percentage: numeric('percentage', { precision: 5, scale: 2 }).default('100'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
