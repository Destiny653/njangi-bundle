import { z } from 'zod';

// 1. Base Fund Schema
export const FundSchema = z.object({
  id: z.string().uuid(),
  organisationId: z.string().uuid(),
  name: z.string().min(3, 'Name must be at least 3 characters'),
  description: z.string().optional(),
  amount: z.string().or(z.number().transform((val) => String(val))), // Handle string or number from API
  type: z.string().optional(),
  balance: z
    .string()
    .or(z.number().transform((val) => String(val)))
    .optional(),
  meetingDay: z.string().optional(),
  meetingFrequency: z.string().optional(),
  meetingTime: z.string().optional(),
  contributionPolicy: z.enum(['fixed', 'open']),
  totalBalance: z
    .string()
    .or(z.number().transform((val) => String(val)))
    .optional(),
  createdAt: z.date().or(z.string()).optional(),
  updatedAt: z.date().or(z.string()).optional(),
});

export const CreateFundSchema = z.object({
  name: z.string().min(3, 'Name is required'),
  description: z.string().optional(),
  amount: z.string().min(1, 'Amount is required'),
  contributionPolicy: z.enum(['fixed', 'open']),
  meetingDay: z.string().min(1, 'Meeting day is required'),
  meetingFrequency: z.string().min(1, 'Meeting frequency is required'),
  meetingTime: z.string().min(1, 'Meeting time is required'),
});

export const UpdateFundSchema = CreateFundSchema.partial();

// Schema for generating sessions
export const GenerateSessionSchema = z.object({
  fundId: z.string().uuid(),
  startDate: z.date(),
});

// --- Types ---
export type Fund = z.infer<typeof FundSchema>;
export type FundFormValues = z.infer<typeof FundSchema>;
export type CreateFundFormValues = z.infer<typeof CreateFundSchema>;
export type UpdateFundFormValues = z.infer<typeof UpdateFundSchema>;
export type GenerateSessionFormValues = z.infer<typeof GenerateSessionSchema>;
