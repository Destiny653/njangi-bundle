import apiClient from '@/lib/axios';
import { Session, GenerateSessionFormValues } from '@/lib/schemas/index.schema';
import { format } from 'date-fns';

import { ApiResponse, PaginatedData, PaginatedResponse } from '@/types/api';

/**
 * Generate sessions for a fund
 */
export const generateSessions = async (
  values: GenerateSessionFormValues,
): Promise<Session[]> => {
  try {
    const payload = {
      fundId: values.fundId,
      startDate: format(values.startDate, 'yyyy-MM-dd'),
    };
    const { data } = await apiClient.post<ApiResponse<Session[]>>(
      '/sessions/generate',
      payload,
    );
    // Handle both wrapped and unwrapped cases if potentially inconsistent
    return data.data || (data as unknown as Session[]);
  } catch (error) {
    throw error;
  }
};

/**
 * Get all sessions for an organisation with optional duration filter
 */
export const findAllSessions = async (
  page = 1,
  limit = 10,
  duration?: string,
  fundId?: string,
): Promise<PaginatedData<Session>> => {
  try {
    const { data } = await apiClient.get<PaginatedResponse<Session>>(
      '/sessions',
      {
        params: { duration, page, limit, fundId },
      },
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get a single session including its contributors and details
 */
export const findSessionById = async (id: string): Promise<Session> => {
  try {
    const { data } = await apiClient.get<ApiResponse<Session>>(
      `/sessions/${id}`,
    );
    return data.data || (data as unknown as Session);
  } catch (error) {
    throw error;
  }
};

/**
 * Update general session data
 */
export const updateSession = async (
  id: string,
  values: unknown,
): Promise<Session> => {
  try {
    const { data } = await apiClient.patch<ApiResponse<Session>>(
      `/sessions/${id}`,
      values,
    );
    return data.data || (data as unknown as Session);
  } catch (error) {
    throw error;
  }
};

/**
 * Assign a beneficiary to a specific session
 * (AssignBeneficiaryDto values)
 */
export const assignSessionBeneficiary = async (
  id: string,
  values: {
    memberId: string;
    payoutAmount?: number;
  },
): Promise<Session> => {
  try {
    const { data } = await apiClient.post<ApiResponse<Session>>(
      `/sessions/${id}/assign-beneficiary`,
      values,
    );
    return data.data || (data as unknown as Session);
  } catch (error) {
    throw error;
  }
};

/**
 * Lifecycle: Start a session (Status -> Ongoing)
 */
export const startSession = async (id: string): Promise<Session> => {
  try {
    const { data } = await apiClient.patch<ApiResponse<Session>>(
      `/sessions/${id}/start`,
    );
    return data.data || (data as unknown as Session);
  } catch (error) {
    throw error;
  }
};

/**
 * Lifecycle: Complete a session (Status -> Completed)
 */
export const completeSession = async (id: string): Promise<Session> => {
  try {
    const { data } = await apiClient.patch<ApiResponse<Session>>(
      `/sessions/${id}/complete`,
    );
    return data.data || (data as unknown as Session);
  } catch (error) {
    throw error;
  }
};

/**
 * Lifecycle: Cancel a session
 */
export const cancelSession = async (id: string): Promise<Session> => {
  try {
    const { data } = await apiClient.patch<ApiResponse<Session>>(
      `/sessions/${id}/cancel`,
    );
    return data.data || (data as unknown as Session);
  } catch (error) {
    throw error;
  }
};

/**
 * Permanently delete a session
 */
export const removeSession = async (id: string): Promise<void> => {
  try {
    await apiClient.delete(`/sessions/${id}`);
  } catch (error) {
    throw error;
  }
};
