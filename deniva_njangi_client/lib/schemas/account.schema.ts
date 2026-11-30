import { z } from 'zod';

export const AccountSchema = z.object({
  id: z.string().uuid(),
  accountNumber: z.string(),
  balance: z.string(),
  fundName: z.string(),
  fundId: z.string().uuid(),
  memberId: z.string().uuid().optional(),
  targetAmount: z.number().optional(),
});

export type Account = z.infer<typeof AccountSchema>;
export type AccountFormValues = z.infer<typeof AccountSchema>;
