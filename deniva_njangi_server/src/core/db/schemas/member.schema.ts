import { pgTable, uuid, timestamp, pgEnum, text } from 'drizzle-orm/pg-core';
import { users } from './user.schema';
import { organisations } from './organisation.schema';

export const memberRoleEnum = pgEnum('member_role', [
  'admin',
  'moderator',
  'member',
]);
export const memberStatusEnum = pgEnum('member_status', [
  'pending',
  'active',
  'suspended',
  'left',
]);

export const members = pgTable('members', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => users.id)
    .notNull(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  role: memberRoleEnum('role').default('member').notNull(),
  status: memberStatusEnum('status').default('active').notNull(),
  alias: text('alias'),
  joinedAt: timestamp('joined_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
