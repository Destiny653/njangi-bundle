import apiClient from '@/lib/axios';
import {
  Transaction,
  UpdateTransactionFormValues,
  TransactionQueryValues,
  CreateTransactionRequestValues,
} from '@/lib/schemas/index.schema';

import { ApiResponse, PaginatedData, PaginatedResponse } from '@/types/api';

/**
 * Create a deposit transaction
 * Forces type to 'deposit'
 */
export const createDeposit = async (
  values: CreateTransactionRequestValues,
): Promise<Transaction> => {
  try {
    const { data } = await apiClient.post('/transactions/deposit', values);
    return data;
  } catch (error) {
    throw error;
  }
};

/**
 * Create a withdrawal transaction
 * Forces type to 'withdrawal'
 */
export const createWithdrawal = async (
  values: CreateTransactionRequestValues,
): Promise<Transaction> => {
  try {
    const { data } = await apiClient.post('/transactions/withdrawal', values);
    return data;
  } catch (error) {
    throw error;
  }
};

/**
 * Create a contribution transaction
 * Forces type to 'contribution'
 */
export const createContribution = async (
  values: CreateTransactionRequestValues,
): Promise<Transaction> => {
  try {
    const { data } = await apiClient.post('/transactions/contribution', values);
    return data;
  } catch (error) {
    throw error;
  }
};

/**
 * Deposit using Account Number or Session Code (Reference)
 */
export const createTransactionByReference = async (values: {
  referenceCode: string;
  amount: string;
  channel: string;
  notes?: string;
}): Promise<Transaction> => {
  try {
    const { data } = await apiClient.post(
      '/transactions/deposit-by-reference',
      values,
    );
    return data;
  } catch (error) {
    throw error;
  }
};

/**
 * Create multiple transactions in bulk
 */
export const createBulkTransactions = async (
  transactions: unknown[],
): Promise<Transaction[]> => {
  try {
    const { data } = await apiClient.post('/transactions/bulk', transactions);
    return data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get all transactions with filtering and pagination
 */
export const findAllTransactions = async (
  query: TransactionQueryValues,
): Promise<PaginatedData<Transaction>> => {
  try {
    const { data } = await apiClient.get<PaginatedResponse<Transaction>>(
      '/transactions',
      { params: query },
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get a specific transaction by ID
 */
export const findTransactionById = async (id: string): Promise<Transaction> => {
  try {
    const { data } = await apiClient.get(`/transactions/${id}`);
    return data;
  } catch (error) {
    throw error;
  }
};

/**
 * Update a transaction (status, notes, etc.)
 */
export const updateTransaction = async (
  id: string,
  values: UpdateTransactionFormValues,
): Promise<Transaction> => {
  try {
    const { data } = await apiClient.patch(`/transactions/${id}`, values);
    return data;
  } catch (error) {
    throw error;
  }
};

/**
 * Generic create transaction
 */
export const createTransaction = async (
  values: CreateTransactionRequestValues | FormData,
): Promise<Transaction> => {
  try {
    const { data } = await apiClient.post<ApiResponse<Transaction>>(
      '/transactions',
      values,
      values instanceof FormData
        ? { headers: { 'Content-Type': 'multipart/form-data' } }
        : undefined,
    );
    return data && data.data ? data.data : (data as unknown as Transaction);
  } catch (error) {
    throw error;
  }
};
