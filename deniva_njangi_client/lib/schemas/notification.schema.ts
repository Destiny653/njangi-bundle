import { z } from 'zod';

export const NotificationSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  organisationId: z.string().uuid().nullable(),
  title: z.string().min(3, 'Title must be at least 3 characters'),
  message: z.string().min(3, 'Message must be at least 3 characters'),
  type: z.string(), // auth, reward, contribution, alert, etc.
  data: z.any().optional().nullable(),
  isRead: z.boolean().default(false),
  createdAt: z.string().or(z.date()),
  isReadAt: z.string().or(z.date()).optional().nullable(),
});

export type Notification = z.infer<typeof NotificationSchema>;
