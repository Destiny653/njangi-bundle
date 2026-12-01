import {
  pgTable,
  uuid,
  text,
  timestamp,
  jsonb,
  boolean,
  numeric,
} from 'drizzle-orm/pg-core';
import { organisations } from './organisation.schema';
import { users } from './user.schema';

export const activityLogs = pgTable('activity_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  actorUserId: uuid('actor_user_id').references(() => users.id),
  actorMemberId: uuid('actor_member_id'),
  actorName: text('actor_name'),
  eventType: text('event_type').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: uuid('entity_id'),
  summary: text('summary').notNull(),
  details: jsonb('details').$type<Record<string, unknown>>(),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const approvalRequests = pgTable('approval_requests', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  requestType: text('request_type').notNull(), // transaction | withdrawal | loan | disbursement | period_reopen
  entityId: uuid('entity_id').notNull(),
  requestedByUserId: uuid('requested_by_user_id').references(() => users.id),
  requestedByMemberId: uuid('requested_by_member_id'),
  amount: numeric('amount', { precision: 14, scale: 2 }),
  status: text('status').default('pending').notNull(), // pending | approved | rejected
  reviewedByUserId: uuid('reviewed_by_user_id').references(() => users.id),
  reviewedAt: timestamp('reviewed_at'),
  notes: text('notes'),
  payload: jsonb('payload').$type<Record<string, unknown>>(),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
