import { z } from 'zod';

export const LoanStatusSchema = z.enum([
  'pending',
  'approved',
  'rejected',
  'disbursed',
  'partially_repaid',
  'repaid',
  'overdue',
]);

export const LoanTypeSchema = z.enum([
  'personal',
  'business',
  'emergency',
  'education',
  'other',
]);

export const LoanSchema = z.object({
  id: z.string().uuid(),
  organisationId: z.string().uuid(),
  memberId: z.string().uuid(),
  fundId: z.string().uuid(),
  loanNumber: z.string().optional(),
  type: LoanTypeSchema,
  status: LoanStatusSchema,
  principalAmount: z
    .string()
    .or(z.number())
    .transform((val) => String(val)),
  interestRate: z
    .string()
    .or(z.number())
    .transform((val) => String(val)),
  totalAmount: z
    .string()
    .or(z.number())
    .transform((val) => String(val))
    .optional(),
  amountDisbursed: z
    .string()
    .or(z.number())
    .transform((val) => String(val))
    .optional(),
  amountRepaid: z
    .string()
    .or(z.number())
    .transform((val) => String(val))
    .optional(),
  outstandingBalance: z
    .string()
    .or(z.number())
    .transform((val) => String(val))
    .optional(),
  repaymentFrequency: z.string(),
  numberOfInstallments: z
    .string()
    .or(z.number())
    .transform((val) => String(val)),
  installmentAmount: z
    .string()
    .or(z.number())
    .transform((val) => String(val))
    .optional(),
  purpose: z.string().optional(),
  collateral: z.string().optional(),
  guarantorIds: z.array(z.string().uuid()).default([]),
  firstRepaymentDate: z.string().or(z.date()),
  deadline: z.string().or(z.date()).optional(),
  maturityDate: z.string().or(z.date()).optional(),
  applicationDate: z.string().or(z.date()).optional(),
  notes: z.string().optional(),
  rejectionReason: z.string().optional(),
  approvedBy: z.string().uuid().optional(),
  disbursedAt: z.string().or(z.date()).optional(),
  createdAt: z.string().or(z.date()),
  updatedAt: z.string().or(z.date()),
});

export const CreateLoanSchema = z.object({
  organisationId: z.string().uuid(),
  memberId: z.string().uuid(),
  fundId: z.string().uuid(),
  type: LoanTypeSchema,
  principalAmount: z.number().min(1, 'Principal amount must be greater than 0'),
  interestRate: z.number().min(0, 'Interest rate cannot be negative'),
  repaymentFrequency: z.string().min(1, 'Repayment frequency is required'),
  numberOfInstallments: z
    .number()
    .int()
    .positive('Number of installments must be at least 1'),
  purpose: z.string().min(3, 'Purpose must be at least 3 characters'),
  collateral: z.string().optional(),
  guarantorIds: z.array(z.string().uuid()),
  firstRepaymentDate: z.date().or(z.string()),
  deadline: z.date().or(z.string()),
  notes: z.string().optional(),
});

export const UpdateLoanSchema = z.object({
  status: LoanStatusSchema.optional(),
  interestRate: z.number().min(0).optional(),
  rejectionReason: z.string().optional(),
  notes: z.string().optional(),
});

export const ApproveLoanSchema = z.object({
  approvedBy: z.string().uuid(),
  notes: z.string().optional(),
});

export const RejectLoanSchema = z.object({
  rejectionReason: z.string().min(1, 'Rejection reason is required'),
});

export const RepayLoanSchema = z.object({
  amount: z.number().positive('Repayment amount must be positive'),
  notes: z.string().optional(),
});

export const LoanRepaymentSchema = z.object({
  id: z.string().uuid(),
  loanId: z.string().uuid(),
  installmentNumber: z.number(),
  dueDate: z.string().or(z.date()),
  principalAmount: z.number(),
  interestAmount: z.number(),
  totalAmount: z.number(),
  status: z.enum(['pending', 'paid', 'overdue']),
  paidAmount: z.number().optional(),
  paidAt: z.string().or(z.date()).optional(),
});

export type Loan = z.infer<typeof LoanSchema>;
export type CreateLoanFormValues = z.infer<typeof CreateLoanSchema>;
export type UpdateLoanFormValues = z.infer<typeof UpdateLoanSchema>;
export type ApproveLoanPayload = z.infer<typeof ApproveLoanSchema>;
export type RejectLoanPayload = z.infer<typeof RejectLoanSchema>;
export type RepayLoanPayload = z.infer<typeof RepayLoanSchema>;
export type LoanRepayment = z.infer<typeof LoanRepaymentSchema>;
