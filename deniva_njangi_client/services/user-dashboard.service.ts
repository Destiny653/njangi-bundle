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
