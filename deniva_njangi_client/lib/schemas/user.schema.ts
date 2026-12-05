import { z } from 'zod';

export const UserSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(3, 'Name must be at least 3 characters'),
  code: z.string().optional(),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().optional(),
  isVerified: z.boolean().default(false),
  avatarUrl: z.string().optional().nullable(),
  createdAt: z.string().or(z.date()),
  updatedAt: z.string().or(z.date()),
});

export const LoginSchema = z.object({
  passcode: z.string().min(8, 'Password must be at least 8 characters'),
  identifier: z.string().email('Enter a valid email address'),
});

export const MemberVerificationSchema = z.object({
  identifier: z.string().min(1, 'Email or Phone is required'),
  code: z.string().min(6, {
    message: 'Your one-time password must be 6 characters.',
  }),
});

export const OrgLoginSchema = z.object({
  slug: z
    .string()
    .min(3, 'Slug must be at least 3 characters')
    .regex(
      /^[a-z0-9-]+$/,
      'Slug can only contain lowercase letters, numbers, and hyphens',
    ),
  email: z.string().email('Enter a valid administrator email address'),
  passcode: z.string().min(8, 'Password must be at least 8 characters'),
});

export const OrgVerificationSchema = z.object({
  code: z.string().min(6, {
    message: 'Your one-time password must be 6 characters.',
  }),
  slug: z.string().min(3, 'Slug must be at least 3 characters'),
});

export type User = z.infer<typeof UserSchema>;
export type UserFormValues = z.infer<typeof UserSchema>;
export type LoginFormValues = z.infer<typeof LoginSchema>;
export type MemberVerificationFormValues = z.infer<
  typeof MemberVerificationSchema
>;
export type OrgLoginFormValues = z.infer<typeof OrgLoginSchema>;
export type OrgVerificationFormValues = z.infer<typeof OrgVerificationSchema>;

// Auth Response Types
export interface MemberLoginResponse {
  message: string;
  demoMode?: boolean;
  demoOtp?: string;
}

export interface MemberVerifyResponse {
  access_token: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    isDemo?: boolean;
  };
}

export interface OrgLoginResponse {
  message: string;
  demoMode?: boolean;
  demoOtp?: string;
}

export interface OrgVerifyResponse {
  access_token: string;
  organisation: {
    id: string;
    name: string;
    slug: string;
    isDemo?: boolean;
  };
  official: {
    id: string;
    name: string;
    phone: string;
    email?: string;
    memberId: string;
    role: string;
  };
}

export interface PlatformLoginResponse {
  access_token: string;
  user: {
    id: string;
    name: string;
    email: string;
    platformRole: string;
    isDemo?: boolean;
  };
}
