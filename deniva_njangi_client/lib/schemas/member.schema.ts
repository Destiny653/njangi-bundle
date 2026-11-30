import { z } from 'zod';

// 1. Base Member Schema
export const MemberSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  organisationId: z.string().uuid(),
  role: z.enum(['admin', 'moderator', 'member']),
  status: z.enum(['pending', 'active', 'suspended', 'left']),
  alias: z.string().optional(),
  createdAt: z.string().or(z.date()),
  updatedAt: z.date().or(z.string()),
  name: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  avatarUrl: z.string().nullable().optional(),
  user: z
    .object({
      id: z.string(),
      name: z.string().nullable(),
      email: z.string().nullable(),
      phone: z.string().nullable(),
      avatarUrl: z.string().nullable(),
      code: z.string().nullable(),
    })
    .optional(),
});

export const CreateMemberSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(1, 'Phone number is required'),
  role: z.enum(['admin', 'moderator', 'member']),
  alias: z.string().optional(),
});

export const UpdateMemberSchema = MemberSchema.pick({
  role: true,
  status: true,
  alias: true,
}).partial();

export const UpdateMemberPermissionsSchema = MemberSchema.pick({
  role: true,
});

export const UpdateMemberStatusSchema = MemberSchema.pick({
  status: true,
});

export type Member = z.infer<typeof MemberSchema>;
export type CreateMemberFormValues = z.infer<typeof CreateMemberSchema>;
export type UpdateMemberFormValues = z.infer<typeof UpdateMemberSchema>;
export type UpdateMemberPermissionsValues = z.infer<
  typeof UpdateMemberPermissionsSchema
>;
export type UpdateMemberStatusValues = z.infer<typeof UpdateMemberStatusSchema>;
