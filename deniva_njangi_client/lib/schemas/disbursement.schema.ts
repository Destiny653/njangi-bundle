import { z } from 'zod';

// 1. Disbursement Rule Schema
export const DisbursementRuleSchema = z.object({
  id: z.string().uuid(),
  organisationId: z.string().uuid('Invalid organisation ID'),
  name: z.string().min(1, 'Rule name is required'),
  expression: z
    .string()
    .min(1, 'Mathematical expression is required')
    .describe('e.g. "{fund_id_a} - {fund_id_b}"'),
  description: z.string().optional(),
  percentage: z
    .string()
    .regex(/^\d+(\.\d+)?$/, 'Percentage must be a valid number string')
    .default('100')
    .optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// 2. Create Disbursement Rule Schema
export const CreateDisbursementRuleSchema = DisbursementRuleSchema.pick({
  organisationId: true,
  name: true,
  expression: true,
  description: true,
  percentage: true,
});

// 3. Update Disbursement Rule Schema (Optional version of Create)
export const UpdateDisbursementRuleSchema =
  CreateDisbursementRuleSchema.partial();

// 4. Calculate Disbursement Schema
export const CalculateDisbursementSchema = z.object({
  ruleId: z.string().uuid('Invalid rule ID'),
  memberId: z.string().uuid('Invalid member ID').optional(),
});

// --- Types ---
export type DisbursementRule = z.infer<typeof DisbursementRuleSchema>;
export type DisbursementRuleValues = z.infer<typeof DisbursementRuleSchema>;
export type CreateDisbursementRuleValues = z.infer<
  typeof CreateDisbursementRuleSchema
>;
export type UpdateDisbursementRuleValues = z.infer<
  typeof UpdateDisbursementRuleSchema
>;
export type CalculateDisbursementValues = z.infer<
  typeof CalculateDisbursementSchema
>;
