import { z } from 'zod';

export const TransactionTypeEnum = z.enum([
  'contribution',
  'withdrawal',
  'loan',
  'repayment',
]);
export const TransactionChannelEnum = z.enum([
  'physical_cash',
  'mobile_money',
  'bank_transfer',
  'card',
  'cheque',
  'online_payment',
  'crypto',
  'internal_transfer',
  'assets',
  'other',
]);
export const TransactionStatusEnum = z.enum([
  'pending',
  'completed',
  'failed',
  'cancelled',
]);

// 2. Base Transaction Schema
export const TransactionSchema = z.object({
  id: z.string().uuid(),
  memberId: z.string().uuid('Invalid member ID'),
  fundId: z.string().uuid('Invalid fund ID'),
  accountId: z.string().uuid().optional(),
  sessionId: z.string().uuid().optional(),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Invalid amount format'),
  type: TransactionTypeEnum.optional(),
  channel: TransactionChannelEnum.default('physical_cash').optional(),
  status: TransactionStatusEnum.default('pending'),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreateTransactionSchema = TransactionSchema.pick({
  memberId: true,
  accountId: true,
  sessionId: true,
  amount: true,
  type: true,
  channel: true,
}).extend({
  fundId: z.string().uuid().optional(),
  description: z.string().optional(),
  attachments: z.array(z.string()).optional(),
  sessionCode: z.string().optional(),
});

export const CreateTransactionRequestSchema = z.object({
  accountNumber: z.string().optional(),
  memberId: z.string().uuid(),
  fundId: z.string().uuid().optional(),
  sessionCode: z.string().optional(),
  amount: z.number(),
  type: z.string(),
  channel: TransactionChannelEnum,
  description: z.string().optional(),
  attachments: z.array(z.string()).optional(),
});

export const UpdateTransactionSchema = CreateTransactionSchema.partial();

export const TransactionQuerySchema = z.object({
  memberId: z.string().uuid().optional(),
  fundId: z.string().uuid().optional(),
  type: TransactionTypeEnum.optional(),
  status: TransactionStatusEnum.optional(),
  channel: TransactionChannelEnum.optional(),
  page: z.string().regex(/^\d+$/).default('1'),
  limit: z.string().regex(/^\d+$/).default('10'),
});

export type Transaction = z.infer<typeof TransactionSchema>;
export type TransactionFormValues = z.infer<typeof TransactionSchema>;
export type CreateTransactionFormValues = z.infer<
  typeof CreateTransactionSchema
>;
export type CreateTransactionRequestValues = z.infer<
  typeof CreateTransactionRequestSchema
>;
export type UpdateTransactionFormValues = z.infer<
  typeof UpdateTransactionSchema
>;
export type TransactionQueryValues = z.infer<typeof TransactionQuerySchema>;
