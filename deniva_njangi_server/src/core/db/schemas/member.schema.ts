import {
  pgTable,
  uuid,
  timestamp,
  pgEnum,
  text,
  jsonb,
  numeric,
  boolean,
} from 'drizzle-orm/pg-core';
import { users } from './user.schema';
import { organisations } from './organisation.schema';

export const memberRoleEnum = pgEnum('member_role', [
  'owner',
  'admin',
  'treasurer',
  'accountant',
  'loan_officer',
  'moderator',
  'auditor',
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
  memberCode: text('member_code'),
  role: memberRoleEnum('role').default('member').notNull(),
  customRoleName: text('custom_role_name'),
  permissions: jsonb('permissions').$type<string[]>().default([]).notNull(),
  approvalLimit: numeric('approval_limit', { precision: 14, scale: 2 }),
  status: memberStatusEnum('status').default('active').notNull(),
  kycStatus: text('kyc_status').default('verified').notNull(),
  alias: text('alias'),
  category: text('category').default('Regular'),
  department: text('department'),
  branch: text('branch'),
  emergencyContact: text('emergency_contact'),
  nextOfKin: text('next_of_kin'),
  isDemo: boolean('is_demo').default(false).notNull(),
  joinedAt: timestamp('joined_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
