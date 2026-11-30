import { z } from 'zod';

export const FounderSchema = z.object({
  founderName: z.string().min(2, 'Name must be at least 2 characters'),
  founderPhone: z.string().min(8, 'Phone number must be at least 8 characters'),
});

export const OrgInfoSchema = z.object({
  name: z.string().min(3, 'Organisation name must be at least 3 characters'),
  slug: z
    .string()
    .min(3, 'Slug must be at least 3 characters')
    .regex(
      /^[a-z0-9-]+$/,
      'Slug can only contain lowercase letters, numbers, and hyphens',
    ),
  description: z.string().optional(),
});

export const OrgSettingsSchema = z.object({
  meetingDay: z.string().min(1, 'Please select a meeting day'),
  meetingFrequency: z
    .enum(['daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'annually'])
    .default('weekly'),
  currency: z.string().default('XAF'),
  allowKyc: z.boolean().default(false),
  requireApproval: z.boolean().default(true),
  maxMembers: z.number().nullable().default(null),
  passcode: z.string().optional(),
});

export const CreateOrgSchema =
  FounderSchema.merge(OrgInfoSchema).merge(OrgSettingsSchema);

export type CreateOrgFormValues = z.infer<typeof CreateOrgSchema>;
export type FounderFormValues = z.infer<typeof FounderSchema>;
export type OrgInfoFormValues = z.infer<typeof OrgInfoSchema>;
export type OrgSettingsFormValues = z.infer<typeof OrgSettingsSchema>;
