import { z } from 'zod';

export const OtpSchema = z.object({
  id: z.string().uuid(),
  identifier: z.string().min(3, 'Identifier must be at least 3 characters'),
  code: z.string().min(6, 'Code must be at least 6 characters'),
  type: z.enum(['email', 'phone']),
  expiresAt: z.date(),
  createdAt: z.date(),
});

export type Otp = z.infer<typeof OtpSchema>;
export type OtpFormValues = z.infer<typeof OtpSchema>;
