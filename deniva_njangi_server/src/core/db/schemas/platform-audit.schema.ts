import { pgTable, uuid, text, timestamp, jsonb } from 'drizzle-orm/pg-core';
import { users } from './user.schema';
import { organisations } from './organisation.schema';

export const platformAuditLogs = pgTable('platform_audit_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  actorId: uuid('actor_id')
    .references(() => users.id)
    .notNull(),
  organisationId: uuid('organisation_id').references(() => organisations.id),
  action: text('action').notNull(),
  details: jsonb('details'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
