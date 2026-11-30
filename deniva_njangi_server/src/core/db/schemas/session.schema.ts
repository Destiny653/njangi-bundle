import { pgTable, uuid, timestamp, text, pgEnum } from 'drizzle-orm/pg-core';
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
  code: text('code').unique().notNull(),
  title: text('title'),
  date: timestamp('date').notNull(),
  status: sessionStatusEnum('status').default('scheduled').notNull(),
  beneficiaryId: uuid('beneficiary_id').references(() => members.id),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
