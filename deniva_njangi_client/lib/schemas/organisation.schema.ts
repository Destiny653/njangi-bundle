import { z } from 'zod';

// 1. Define the internal Settings schema (for the jsonb field)
export const OrganisationSettingsSchema = z.object({
  allowKyc: z.boolean(),
  currency: z.string().optional(),
  maxMembers: z.number().nullable(),
  emailNotifications: z.boolean(),
  smsNotifications: z.boolean(),
  inAppNotifications: z.boolean(),
  requireApproval: z.boolean(),
  makerChecker: z.boolean().optional(),
  latePenaltyPercent: z.number().optional(),
  gracePeriodDays: z.number().optional(),
  paymentMethods: z.object({
    mobile_money: z.object({
      enabled: z.boolean(),
      paymentLink: z.string().optional(),
    }),
  }),
});

export const OrganisationSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(3, 'Organisation name must be at least 3 characters'),
  slug: z
    .string()
    .min(3, 'Slug must be at least 3 characters')
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase with hyphens'),
  passcode: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  category: z.string().optional().nullable(),
  logoUrl: z.string().optional().nullable(), // Added logoUrl
  apiKey: z.string().optional().nullable(),
  apiSecret: z.string().optional().nullable(),

  meetingDay: z.string().optional().nullable(),
  meetingFrequency: z.string().optional().nullable(),

  settings: OrganisationSettingsSchema,

  createdBy: z.string().uuid().optional().nullable(),
  createdAt: z.date().or(z.string()),
  updatedAt: z.date().or(z.string()),
});

export const UpdateOrgSchema = z.object({
  name: z
    .string()
    .min(3, 'Organisation name must be at least 3 characters')
    .optional(),
  description: z.string().optional().nullable(),
  logoUrl: z.string().optional().nullable(),
  settings: OrganisationSettingsSchema.optional(),
});

export type UpdateOrgFormValues = z.infer<typeof UpdateOrgSchema>;

export const FounderSchema = z.object({
  founderName: z.string().min(2, 'Name must be at least 2 characters'),
  founderPhone: z.string().min(8, 'Phone number must be at least 8 characters'),
  founderEmail: z.string().email('Invalid email address'),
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

export const OrgAuthSchema = z.object({
  slug: z
    .string()
    .min(3, 'Slug must be at least 3 characters')
    .regex(
      /^[a-z0-9-]+$/,
      'Slug can only contain lowercase letters, numbers, and hyphens',
    ),
  passcode: z.string().min(4, 'Passcode must be at least 4 characters'),
  identifier: z.string().min(1, 'Email or Phone is required'),
});

export const OrgSettingsSchema = z.object({
  allowKyc: z.boolean(),
  requireApproval: z.boolean(),
  maxMembers: z.number().nullable(),
  passcode: z.string().min(4, 'Passcode must be at least 4 characters'),
});

export const CreateOrgSchema =
  FounderSchema.merge(OrgInfoSchema).merge(OrgSettingsSchema);

export type Organisation = z.infer<typeof OrganisationSchema>;
export type OrganisationSettings = z.infer<typeof OrganisationSettingsSchema>;
export type CreateOrgFormValues = z.infer<typeof CreateOrgSchema>;
export type FounderFormValues = z.infer<typeof FounderSchema>;
export type OrgInfoFormValues = z.infer<typeof OrgInfoSchema>;
export type OrgSettingsFormValues = z.infer<typeof OrgSettingsSchema>;
export type OrgAuthFormValues = z.infer<typeof OrgAuthSchema>;

// API Response Types
export interface CreateOrgAdmin {
  id: string;
  name: string;
  code: string;
  email: string;
  phone: string;
  isVerified: boolean;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrgResponse {
  message: string;
  organisation: Organisation;
  admin: CreateOrgAdmin;
}

export const UserOrganisationSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  description: z.string().optional().nullable(),
  memberId: z.string().uuid(),
  role: z.string(),
  alias: z.string().optional().nullable(),
});

export type UserOrganisation = z.infer<typeof UserOrganisationSchema>;
