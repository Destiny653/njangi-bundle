import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  pgEnum,
  jsonb,
} from 'drizzle-orm/pg-core';

export const platformRoleEnum = pgEnum('platform_role', [
  'none',
  'support',
  'admin',
]);

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  neonAuthUserId: text('neon_auth_user_id').unique(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  email: text('email').unique(),
  phone: text('phone').unique(),
  password: text('password'),
  platformRole: platformRoleEnum('platform_role').default('none').notNull(),
  platformPermissions: jsonb('platform_permissions')
    .$type<string[]>()
    .default([])
    .notNull(),
  status: text('status').default('active').notNull(),
  isDemo: boolean('is_demo').default(false).notNull(),
  isVerified: boolean('is_verified').default(false),
  avatarUrl: text('avatar_url'),
  lastLoginAt: timestamp('last_login_at'),
  metadata: jsonb('metadata').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
