import apiClient from '@/lib/axios';
import {
  UserOrganisation,
  Transaction,
  Account,
  Notification,
  User,
} from '@/lib/schemas/index.schema';
import { PaginatedData, ApiResponse } from '@/types/api';

/**
 * Get current authenticated user profile
 */
export const getMe = async (): Promise<User> => {
  try {
    const { data } = await apiClient.get<ApiResponse<User>>('/users/me');
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get all organisations the user belongs to
 */
export const getUserOrganisations = async (): Promise<UserOrganisation[]> => {
  try {
    const { data } = await apiClient.get<ApiResponse<UserOrganisation[]>>(
      '/users/me/organisations',
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get all user transactions (optional filter by organisation)
 */
export const getUserTransactions = async (params?: {
  organisationId?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedData<Transaction>> => {
  try {
    const { data } = await apiClient.get<
      ApiResponse<PaginatedData<Transaction>>
    >('/users/me/transactions', {
      params,
    });
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get all user accounts (optional filter by organisation)
 */
export const getUserAccounts = async (params?: {
  organisationId?: string;
}): Promise<Account[]> => {
  try {
    const { data } = await apiClient.get<ApiResponse<Account[]>>(
      '/users/me/accounts',
      {
        params,
      },
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get user notifications
 */
export const getUserNotifications = async (
  page = 1,
  limit = 10,
): Promise<PaginatedData<Notification>> => {
  try {
    const { data } = await apiClient.get<
      ApiResponse<PaginatedData<Notification>>
    >('/users/me/notifications', {
      params: { page, limit },
    });
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const updateMe = async (payload: {
  name?: string;
  phone?: string;
  avatarUrl?: string;
}): Promise<User> => {
  const { data } = await apiClient.patch<ApiResponse<User>>('/users/me', payload);
  return data.data;
};

export const changeMyPassword = async (payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ message: string }> => {
  const { data } = await apiClient.post<ApiResponse<{ message: string }>>(
    '/users/me/change-password',
    payload,
  );
  return data.data;
};

export const markMyNotificationRead = async (id: number) => {
  const { data } = await apiClient.patch<ApiResponse<Record<string, unknown>>>(
    `/users/me/notifications/${id}/read`,
  );
  return data.data;
};
