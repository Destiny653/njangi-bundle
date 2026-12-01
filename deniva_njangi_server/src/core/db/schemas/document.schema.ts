import {
  pgTable,
  uuid,
  text,
  timestamp,
  numeric,
  jsonb,
  boolean,
} from 'drizzle-orm/pg-core';
import { organisations } from './organisation.schema';
import { users } from './user.schema';

export const documentRecords = pgTable('document_records', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  documentNumber: text('document_number').unique().notNull(),
  documentType: text('document_type').notNull(), // transaction_receipt | deposit_slip | withdrawal_receipt | loan_agreement | repayment_receipt | member_statement | financial_report
  entityType: text('entity_type').notNull(), // transaction | loan | member | report
  entityId: uuid('entity_id'),
  memberId: uuid('member_id'),
  title: text('title').notNull(),
  amount: numeric('amount', { precision: 14, scale: 2 }),
  currency: text('currency').default('XAF').notNull(),
  verificationHash: text('verification_hash').notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  issuedBy: uuid('issued_by').references(() => users.id),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
