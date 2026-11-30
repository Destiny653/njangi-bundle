import apiClient from '@/lib/axios';
import { Notification } from '@/lib/schemas/index.schema';

/**
 * Interface for pagination parameters
 */
export interface PaginationParams {
  page?: number;
  limit?: number;
}

/**
 * Get notifications for the authenticated user
 * Backend handles userId via JWT
 */
export const getUserNotifications = async (
  params: PaginationParams = { page: 1, limit: 10 },
): Promise<Notification[]> => {
  try {
    const { data } = await apiClient.get('/notifications/user', {
      params: {
        page: params.page?.toString(),
        limit: params.limit?.toString(),
      },
    });
    return data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get notifications for the authenticated organization
 * Backend handles orgId via JWT
 */
export const getOrgNotifications = async (
  params: PaginationParams = { page: 1, limit: 10 },
): Promise<Notification[]> => {
  try {
    const { data } = await apiClient.get('/notifications/org', {
      params: {
        page: params.page?.toString(),
        limit: params.limit?.toString(),
      },
    });
    return data;
  } catch (error) {
    throw error;
  }
};

/**
 * Mark a specific notification as read
 * Note: id is a number as per ParseIntPipe in the controller
 */
export const markNotificationAsRead = async (
  id: number | string,
): Promise<Notification> => {
  try {
    const { data } = await apiClient.patch(`/notifications/${id}/read`);
    return data;
  } catch (error) {
    throw error;
  }
};
