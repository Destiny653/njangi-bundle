import {
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
  boolean,
  jsonb,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { users } from './user.schema';
import { organisations } from './organisation.schema';

export const notificationTypeEnum = pgEnum('notification_type', [
  'transaction',
  'fund',
  'organisation',
  'auth',
  'loan',
  'njangi',
  'savings',
  'system',
]);

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').references(() => users.id),
  organisationId: uuid('organisation_id').references(() => organisations.id),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: notificationTypeEnum('type').notNull(),
  channel: text('channel').default('in_app').notNull(),
  priority: text('priority').default('normal').notNull(),
  deliveryStatus: text('delivery_status').default('delivered').notNull(),

  data: jsonb('data').$type<Record<string, unknown>>(),
  isRead: boolean('is_read').default(false),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});
