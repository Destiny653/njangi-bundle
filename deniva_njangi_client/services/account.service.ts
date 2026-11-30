import apiClient from '@/lib/axios';
import { Account } from '@/lib/schemas/index.schema';

import { ApiResponse, PaginatedData, PaginatedResponse } from '@/types/api';

/**
 * Get accounts for a specific member
 */
export const findAccountsByMemberId = async (
  memberId: string,
): Promise<PaginatedData<Account>> => {
  try {
    const { data } = await apiClient.get<PaginatedResponse<Account>>(
      `/accounts/member/${memberId}`,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get accounts for a specific fund
 */
export const findAccountsByFundId = async (
  fundId: string,
): Promise<PaginatedData<Account>> => {
  try {
    const { data } = await apiClient.get<PaginatedResponse<Account>>(
      `/accounts/fund/${fundId}`,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get a specific member's account in a specific fund
 */
export const findAccountByFundAndMember = async (
  fundId: string,
  memberId: string,
): Promise<Account> => {
  try {
    const { data } = await apiClient.get<ApiResponse<Account>>(
      `/accounts/fund/${fundId}/member/${memberId}`,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};
