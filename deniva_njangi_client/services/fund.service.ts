import apiClient from '@/lib/axios';
import {
  Fund,
  Account,
  CreateFundFormValues,
  UpdateFundFormValues,
} from '@/lib/schemas/index.schema';
import { ApiResponse } from '@/types/api';

/**
 * Create a new fund
 */
export const createFund = async (
  values: CreateFundFormValues,
): Promise<Fund> => {
  try {
    const { data } = await apiClient.post('/funds', values);
    return data;
  } catch (error) {
    throw error;
  }
};

export const findAllFunds = async (organisationId: string) => {
  try {
    const { data } = await apiClient.get<ApiResponse<Fund[]>>(`/funds`, {
      params: { organisationId },
    });
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const findFundById = async (id: string): Promise<Fund> => {
  try {
    const { data } = await apiClient.get<ApiResponse<Fund>>(`/funds/${id}`);
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const updateFund = async (
  id: string,
  values: UpdateFundFormValues,
): Promise<Fund> => {
  try {
    const { data } = await apiClient.patch(`/funds/${id}`, values);
    return data;
  } catch (error) {
    throw error;
  }
};

export const findAccountByNumber = async (
  accountNumber: string,
): Promise<Account> => {
  try {
    const { data } = await apiClient.get(`/funds/accounts/${accountNumber}`);
    return data;
  } catch (error) {
    throw error;
  }
};

export const deleteFund = async (id: string): Promise<void> => {
  try {
    await apiClient.delete(`/funds/${id}`);
  } catch (error) {
    throw error;
  }
};
