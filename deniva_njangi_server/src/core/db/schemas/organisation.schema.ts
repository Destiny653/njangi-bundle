import {
  pgTable,
  uuid,
  text,
  timestamp,
  jsonb,
  pgEnum,
  boolean,
  integer,
} from 'drizzle-orm/pg-core';
import { users } from './user.schema';

export const organisationAccessEnum = pgEnum('organisation_access', [
  'active',
  'restricted',
  'suspended',
  'pending',
  'archived',
]);

export const organisations = pgTable('organisations', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  category: text('category').default('Community Savings Cooperative'),
  passcode: text('passcode'),
  description: text('description'),
  logoUrl: text('logo_url'),
  address: text('address'),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  registrationNumber: text('registration_number'),
  apiKey: text('api_key').unique(),
  apiSecret: text('api_secret').unique(),
  accessStatus: organisationAccessEnum('access_status')
    .default('active')
    .notNull(),
  accessReason: text('access_reason'),
  accessUpdatedAt: timestamp('access_updated_at'),
  accessUpdatedBy: uuid('access_updated_by').references(() => users.id),

  planCode: text('plan_code').default('free').notNull(),
  isDemo: boolean('is_demo').default(false).notNull(),
  policyVersion: integer('policy_version').default(1).notNull(),

  meetingDay: text('meeting_day'),
  meetingFrequency: text('meeting_frequency').default('weekly'),

  settings: jsonb('settings')
    .$type<Record<string, unknown>>()
    .default({
      allowKyc: false,
      requireApproval: true,
      currency: 'XAF',
      maxMembers: null,
      emailNotifications: true,
      smsNotifications: false,
      inAppNotifications: true,
      decimalPrecision: 2,
      roundingMode: 'HALF_UP',
      financialYearStartMonth: 1,
      paymentMethods: {
        mobile_money: { enabled: true, paymentLink: '' },
        physical_cash: { enabled: true },
        bank_transfer: { enabled: false },
      },
      structure: {
        departments: [],
        branches: [],
        committees: [],
        membershipCategories: ['Regular', 'Executive', 'Honorary'],
      },
      policies: {
        makerCheckerRequired: true,
        selfApprovalAllowed: false,
        defaultGracePeriodDays: 3,
      },
    })
    .notNull(),

  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
