import { z } from 'zod';

export const ReportSchema = z.object({
  id: z.string().uuid(),
  organisationId: z.string().uuid(),
  title: z.string().min(3, 'Title must be at least 3 characters'),
  data: z.any().optional(),
  createdAt: z.date(),
});

export type Report = z.infer<typeof ReportSchema>;
export type ReportFormValues = z.infer<typeof ReportSchema>;
