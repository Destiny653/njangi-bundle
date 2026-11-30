import { z } from 'zod';

export const SessionStatusEnum = z.enum([
  'scheduled',
  'ongoing',
  'completed',
  'cancelled',
]);

// 1. Contribution Schema
export const ContributionSchema = z.object({
  id: z.string().uuid(),
  amount: z.string().or(z.number()),
  type: z.string(),
  status: z.string(),
  createdAt: z.date().or(z.string()),
  channel: z.string(),
  member: z.object({
    id: z.string(),
    name: z.string().nullable(),
    alias: z.string().nullable(),
  }),
});

// 2. Base Session Schema
export const SessionSchema = z.object({
  id: z.string().uuid(),
  organisationId: z.string().uuid('Invalid organisation ID'),
  fundId: z.string().uuid('Invalid fund ID'),
  code: z.string().min(1, 'Session code is required'),
  title: z.string().optional().nullable(),
  date: z.date().or(z.string()), // Accepts Date object or ISO string
  status: SessionStatusEnum.default('scheduled'),
  beneficiary: z.object({
    id: z.string(),
    name: z.string().nullable(),
    email: z.string().nullable(),
    phone: z.string().nullable(),
  }),
  notes: z.string().optional().nullable(),
  createdAt: z.date().or(z.string()),
  updatedAt: z.date().or(z.string()),
  contributions: z.array(ContributionSchema).optional(),
});

export type Session = z.infer<typeof SessionSchema>;
export type SessionFormValues = z.infer<typeof SessionSchema>;
