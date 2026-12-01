import {
  pgTable,
  uuid,
  text,
  timestamp,
  numeric,
  integer,
  boolean,
  pgEnum,
  jsonb,
} from 'drizzle-orm/pg-core';
import { organisations } from './organisation.schema';
import { funds } from './fund.schema';
import { members } from './member.schema';
import { users } from './user.schema';

export const interestMethodEnum = pgEnum('interest_calculation_method', [
  'flat_rate',
  'reducing_balance',
  'declining_fixed_installment',
  'simple',
  'compound',
  'zero_interest',
  'custom',
]);

export const ratePeriodEnum = pgEnum('interest_rate_period', [
  'daily',
  'weekly',
  'monthly',
  'annual',
]);

export const loanStatusEnum = pgEnum('loan_status', [
  'draft',
  'submitted',
  'pending',
  'under_review',
  'awaiting_guarantors',
  'approved',
  'rejected',
  'awaiting_disbursement',
  'disbursed',
  'active',
  'partially_repaid',
  'overdue',
  'in_default',
  'restructured',
  'repaid',
  'fully_repaid',
  'written_off',
  'cancelled',
]);

export const installmentStatusEnum = pgEnum('installment_status', [
  'upcoming',
  'pending',
  'due',
  'partially_paid',
  'paid',
  'overdue',
  'rescheduled',
  'waived',
]);

export const loanProducts = pgTable('loan_products', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  fundId: uuid('fund_id').references(() => funds.id),
  name: text('name').notNull(),
  category: text('category').default('personal').notNull(), // personal | business | emergency | short_term | long_term | savings_backed
  description: text('description'),
  currency: text('currency').default('XAF').notNull(),

  minAmount: numeric('min_amount', { precision: 14, scale: 2 })
    .default('5000')
    .notNull(),
  maxAmount: numeric('max_amount', { precision: 14, scale: 2 })
    .default('5000000')
    .notNull(),
  minMembershipDays: integer('min_membership_days').default(0).notNull(),
  minSavingsBalance: numeric('min_savings_balance', {
    precision: 14,
    scale: 2,
  })
    .default('0')
    .notNull(),
  maxLoanToSavingsRatio: numeric('max_loan_to_savings_ratio', {
    precision: 6,
    scale: 2,
  }),

  interestMethod: interestMethodEnum('interest_method')
    .default('flat_rate')
    .notNull(),
  interestRate: numeric('interest_rate', { precision: 8, scale: 4 })
    .default('5')
    .notNull(),
  ratePeriod: ratePeriodEnum('rate_period').default('monthly').notNull(),
  compoundingPeriod: text('compounding_period').default('monthly'),
  dayCountConvention: text('day_count_convention').default('30/360').notNull(),

  processingFeePercent: numeric('processing_fee_percent', {
    precision: 6,
    scale: 2,
  })
    .default('0')
    .notNull(),
  insuranceFeePercent: numeric('insurance_fee_percent', {
    precision: 6,
    scale: 2,
  })
    .default('0')
    .notNull(),
  adminFeeFlat: numeric('admin_fee_flat', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),

  repaymentFrequency: text('repayment_frequency').default('monthly').notNull(),
  minDurationInstallments: integer('min_duration_installments')
    .default(1)
    .notNull(),
  maxDurationInstallments: integer('max_duration_installments')
    .default(24)
    .notNull(),
  gracePeriodDays: integer('grace_period_days').default(3).notNull(),
  latePenaltyPercent: numeric('late_penalty_percent', {
    precision: 6,
    scale: 2,
  })
    .default('2')
    .notNull(),
  requiredGuarantors: integer('required_guarantors').default(1).notNull(),
  requiresCollateral: boolean('requires_collateral').default(false).notNull(),
  maxConcurrentLoans: integer('max_concurrent_loans').default(2).notNull(),
  earlyRepaymentAllowed: boolean('early_repayment_allowed')
    .default(true)
    .notNull(),
  paymentAllocationOrder: jsonb('payment_allocation_order')
    .$type<string[]>()
    .default(['penalties', 'fees', 'interest', 'principal'])
    .notNull(),

  status: text('status').default('active').notNull(),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const loans = pgTable('loans', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  productId: uuid('product_id').references(() => loanProducts.id),
  memberId: uuid('member_id')
    .references(() => members.id)
    .notNull(),
  fundId: uuid('fund_id')
    .references(() => funds.id)
    .notNull(),
  loanNumber: text('loan_number').unique().notNull(),
  type: text('type').default('personal').notNull(),
  status: loanStatusEnum('status').default('pending').notNull(),
  currency: text('currency').default('XAF').notNull(),

  // Contractual Snapshot (immutable once approved/disbursed)
  principalAmount: numeric('principal_amount', {
    precision: 14,
    scale: 2,
  }).notNull(),
  interestMethod: interestMethodEnum('interest_method')
    .default('flat_rate')
    .notNull(),
  interestRate: numeric('interest_rate', { precision: 8, scale: 4 }).notNull(),
  ratePeriod: ratePeriodEnum('rate_period').default('monthly').notNull(),
  repaymentFrequency: text('repayment_frequency').default('monthly').notNull(),
  numberOfInstallments: integer('number_of_installments').notNull(),
  totalFees: numeric('total_fees', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  totalInterest: numeric('total_interest', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  totalAmount: numeric('total_amount', { precision: 14, scale: 2 }).notNull(),
  installmentAmount: numeric('installment_amount', {
    precision: 14,
    scale: 2,
  }).notNull(),
  gracePeriodDays: integer('grace_period_days').default(3).notNull(),
  latePenaltyPercent: numeric('late_penalty_percent', {
    precision: 6,
    scale: 2,
  })
    .default('0')
    .notNull(),
  paymentAllocationOrder: jsonb('payment_allocation_order')
    .$type<string[]>()
    .default(['penalties', 'fees', 'interest', 'principal'])
    .notNull(),

  // Live balances (backed by transactions & repayments)
  amountDisbursed: numeric('amount_disbursed', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  principalRepaid: numeric('principal_repaid', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  interestRepaid: numeric('interest_repaid', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  feesRepaid: numeric('fees_repaid', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  penaltiesRepaid: numeric('penalties_repaid', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  amountRepaid: numeric('amount_repaid', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  outstandingPrincipal: numeric('outstanding_principal', {
    precision: 14,
    scale: 2,
  })
    .default('0')
    .notNull(),
  outstandingInterest: numeric('outstanding_interest', {
    precision: 14,
    scale: 2,
  })
    .default('0')
    .notNull(),
  outstandingPenalties: numeric('outstanding_penalties', {
    precision: 14,
    scale: 2,
  })
    .default('0')
    .notNull(),
  unappliedCredit: numeric('unapplied_credit', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  outstandingBalance: numeric('outstanding_balance', {
    precision: 14,
    scale: 2,
  }).notNull(),

  purpose: text('purpose'),
  collateral: text('collateral'),
  guarantorIds: jsonb('guarantor_ids').$type<string[]>().default([]).notNull(),
  firstRepaymentDate: timestamp('first_repayment_date').notNull(),
  deadline: timestamp('deadline'),
  maturityDate: timestamp('maturity_date'),
  applicationDate: timestamp('application_date').defaultNow().notNull(),
  approvedAt: timestamp('approved_at'),
  approvedBy: uuid('approved_by'),
  disbursedAt: timestamp('disbursed_at'),
  disbursedBy: uuid('disbursed_by').references(() => users.id),
  closedAt: timestamp('closed_at'),
  rejectionReason: text('rejection_reason'),
  notes: text('notes'),
  termsSnapshot: jsonb('terms_snapshot').$type<Record<string, unknown>>(),
  isDemo: boolean('is_demo').default(false).notNull(),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const loanGuarantors = pgTable('loan_guarantors', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  loanId: uuid('loan_id')
    .references(() => loans.id)
    .notNull(),
  guarantorMemberId: uuid('guarantor_member_id')
    .references(() => members.id)
    .notNull(),
  guaranteedAmount: numeric('guaranteed_amount', { precision: 14, scale: 2 }),
  status: text('status').default('pending').notNull(), // pending | accepted | rejected
  respondedAt: timestamp('responded_at'),
  notes: text('notes'),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const loanRepaymentSchedules = pgTable('loan_repayment_schedules', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  loanId: uuid('loan_id')
    .references(() => loans.id)
    .notNull(),
  installmentNumber: integer('installment_number').notNull(),
  dueDate: timestamp('due_date').notNull(),
  openingPrincipal: numeric('opening_principal', {
    precision: 14,
    scale: 2,
  }).notNull(),
  principalAmount: numeric('principal_amount', {
    precision: 14,
    scale: 2,
  }).notNull(),
  interestAmount: numeric('interest_amount', {
    precision: 14,
    scale: 2,
  }).notNull(),
  feeAmount: numeric('fee_amount', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  penaltyAmount: numeric('penalty_amount', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  totalAmount: numeric('total_amount', { precision: 14, scale: 2 }).notNull(),
  paidAmount: numeric('paid_amount', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  paidPrincipal: numeric('paid_principal', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  paidInterest: numeric('paid_interest', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  paidFees: numeric('paid_fees', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  paidPenalties: numeric('paid_penalties', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  outstandingAmount: numeric('outstanding_amount', {
    precision: 14,
    scale: 2,
  }).notNull(),
  closingPrincipal: numeric('closing_principal', {
    precision: 14,
    scale: 2,
  }).notNull(),
  status: installmentStatusEnum('status').default('pending').notNull(),
  paidAt: timestamp('paid_at'),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const loanRepayments = pgTable('loan_repayments', {
  id: uuid('id').defaultRandom().primaryKey(),
  organisationId: uuid('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  loanId: uuid('loan_id')
    .references(() => loans.id)
    .notNull(),
  transactionId: uuid('transaction_id'),
  reference: text('reference').unique().notNull(),
  amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
  allocatedPenalty: numeric('allocated_penalty', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  allocatedFee: numeric('allocated_fee', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  allocatedInterest: numeric('allocated_interest', { precision: 14, scale: 2 })
    .default('0')
    .notNull(),
  allocatedPrincipal: numeric('allocated_principal', {
    precision: 14,
    scale: 2,
  })
    .default('0')
    .notNull(),
  unappliedCreditAdded: numeric('unapplied_credit_added', {
    precision: 14,
    scale: 2,
  })
    .default('0')
    .notNull(),
  channel: text('channel').default('physical_cash').notNull(),
  recordedBy: uuid('recorded_by').references(() => users.id),
  isReversed: boolean('is_reversed').default(false).notNull(),
  notes: text('notes'),
  isDemo: boolean('is_demo').default(false).notNull(),
  paidAt: timestamp('paid_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
