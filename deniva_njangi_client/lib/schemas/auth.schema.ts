import { z } from 'zod';

export const PasswordResetRequestSchema = z.object({
  identifier: z.string().min(1, 'Email or phone is required'),
});

export const PasswordResetVerifySchema = z.object({
  identifier: z.string().min(1, 'Email or phone is required'),
  code: z.string().min(1, 'OTP code is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export type PasswordResetRequestValues = z.infer<
  typeof PasswordResetRequestSchema
>;
export type PasswordResetVerifyValues = z.infer<
  typeof PasswordResetVerifySchema
>;
