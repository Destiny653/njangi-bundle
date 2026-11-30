import apiClient from '@/lib/axios';
import {
  DisbursementRule,
  CreateDisbursementRuleValues,
  CalculateDisbursementValues,
} from '@/lib/schemas/index.schema';
import { ApiResponse } from '@/types/api';

export const createDisbursementRule = async (
  values: CreateDisbursementRuleValues,
): Promise<DisbursementRule> => {
  try {
    const { data } = await apiClient.post('/disbursement-rules', values);
    return data;
  } catch (error) {
    throw error;
  }
};

export const findAllDisbursementRules = async (
  organisationId: string,
): Promise<DisbursementRule[]> => {
  try {
    const { data } = await apiClient.get<ApiResponse<DisbursementRule[]>>(
      '/disbursement-rules',
      {
        params: { organisationId },
      },
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const calculateDisbursement = async (
  values: CalculateDisbursementValues,
): Promise<unknown> => {
  try {
    const { data } = await apiClient.post(
      '/disbursement-rules/calculate',
      values,
    );
    return data;
  } catch (error) {
    throw error;
  }
};

export const updateDisbursementRule = async (
  id: string,
  values: Partial<CreateDisbursementRuleValues>,
): Promise<DisbursementRule> => {
  try {
    const { data } = await apiClient.patch(`/disbursement-rules/${id}`, values);
    return data;
  } catch (error) {
    throw error;
  }
};

export const deleteDisbursementRule = async (id: string): Promise<void> => {
  try {
    await apiClient.delete(`/disbursement-rules/${id}`);
  } catch (error) {
    throw error;
  }
};
