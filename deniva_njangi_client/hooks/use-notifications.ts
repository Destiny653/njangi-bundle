import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getUserNotifications,
  getOrgNotifications,
  markNotificationAsRead,
  PaginationParams,
} from '@/services/notifications.service';
import { toast } from 'sonner';
import { AxiosError } from 'axios';

export const useNotifications = () => {
  const queryClient = useQueryClient();

  // Queries
  const useUserNotifications = (params?: PaginationParams) =>
    useQuery({
      queryKey: ['notifications', 'user', params],
      queryFn: () => getUserNotifications(params),
    });

  const useOrgNotifications = (params?: PaginationParams) =>
    useQuery({
      queryKey: ['notifications', 'org', params],
      queryFn: () => getOrgNotifications(params),
    });

  // Mutations
  const useMarkAsRead = () =>
    useMutation({
      mutationFn: (id: number | string) => markNotificationAsRead(id),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Failed to mark as read');
      },
    });

  return {
    useUserNotifications,
    useOrgNotifications,
    useMarkAsRead,
  };
};
