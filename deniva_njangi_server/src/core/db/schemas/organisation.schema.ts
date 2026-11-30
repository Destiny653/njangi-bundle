import {
  pgTable,
  uuid,
  text,
  timestamp,
  jsonb,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { users } from './user.schema';

export const organisationAccessEnum = pgEnum('organisation_access', [
  'active',
  'restricted',
  'suspended',
]);

export const organisations = pgTable('organisations', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  passcode: text('passcode'),
  description: text('description'),
  apiKey: text('api_key').unique(),
  apiSecret: text('api_secret').unique(),
  accessStatus: organisationAccessEnum('access_status')
    .default('active')
    .notNull(),
  accessReason: text('access_reason'),
  accessUpdatedAt: timestamp('access_updated_at'),
  accessUpdatedBy: uuid('access_updated_by').references(() => users.id),

  meetingDay: text('meeting_day'),
  meetingFrequency: text('meeting_frequency').default('weekly'),

  settings: jsonb('settings')
    .default({
      allowKyc: false,
      requireApproval: true,
      currency: 'XAF',
      maxMembers: null,
    })
    .notNull(),

  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
