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
]);
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').references(() => users.id),
  organisationId: uuid('organisation_id').references(() => organisations.id),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: notificationTypeEnum('type').notNull(),

  data: jsonb('data'),
  isRead: boolean('is_read').default(false),
  createdAt: timestamp('created_at').defaultNow(),
});
