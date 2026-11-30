import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  pgEnum,
} from 'drizzle-orm/pg-core';

export const platformRoleEnum = pgEnum('platform_role', ['none', 'admin']);

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  email: text('email').unique(),
  phone: text('phone').unique(),
  password: text('password'),
  platformRole: platformRoleEnum('platform_role').default('none').notNull(),
  isVerified: boolean('is_verified').default(false),
  avatarUrl: text('avatar_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
