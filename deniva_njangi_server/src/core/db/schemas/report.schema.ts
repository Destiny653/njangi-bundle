import {
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
  jsonb,
} from 'drizzle-orm/pg-core';
import { organisations } from './organisation.schema';

export const reports = pgTable('reports', {
  id: serial('id').primaryKey(),
  organisationId: uuid('organisation_id').references(() => organisations.id),
  title: text('title').notNull(),
  data: jsonb('data'),
  createdAt: timestamp('created_at').defaultNow(),
});
