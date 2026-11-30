import { useQuery } from '@tanstack/react-query';
import {
  getMe,
  getUserOrganisations,
  getUserTransactions,
  getUserAccounts,
  getUserNotifications,
} from '@/services/user-dashboard.service';

/**
 * Hook to fetch current user profile
 */
export const useMe = () => {
  return useQuery({
    queryKey: ['user', 'me'],
    queryFn: () => getMe(),
  });
};

/**
 * Hook to fetch user organisations
 */
export const useUserOrganisations = () => {
  return useQuery({
    queryKey: ['user', 'organisations'],
    queryFn: () => getUserOrganisations(),
  });
};

/**
 * Hook to fetch user transactions
 */
export const useUserTransactions = (params?: {
  organisationId?: string;
  page?: number;
  limit?: number;
}) => {
  return useQuery({
    queryKey: ['user', 'transactions', params],
    queryFn: () => getUserTransactions(params),
  });
};

/**
 * Hook to fetch user accounts
 */
export const useUserAccounts = (params?: { organisationId?: string }) => {
  return useQuery({
    queryKey: ['user', 'accounts', params],
    queryFn: () => getUserAccounts(params),
  });
};

/**
 * Hook to fetch user notifications
 */
export const useUserNotifications = (page = 1, limit = 10) => {
  return useQuery({
    queryKey: ['user', 'notifications', page, limit],
    queryFn: () => getUserNotifications(page, limit),
    refetchInterval: 30000, // Poll every 30 seconds for new notifications
  });
};
