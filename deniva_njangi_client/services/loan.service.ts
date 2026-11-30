import apiClient from '@/lib/axios';
import {
  Loan,
  CreateLoanFormValues,
  UpdateLoanFormValues,
  ApproveLoanPayload,
  RejectLoanPayload,
  RepayLoanPayload,
  LoanRepayment,
} from '@/lib/schemas/index.schema';
import { PaginatedData, ApiResponse } from '@/types/api';

/**
 * Create a new loan application
 */
export const createLoan = async (
  values: CreateLoanFormValues,
): Promise<Loan> => {
  try {
    const { data } = await apiClient.post<ApiResponse<Loan>>('/loans', values);
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Find all loans with optional filters
 */
export const findAllLoans = async (params: {
  page?: number;
  limit?: number;
  memberId?: string;
  fundId?: string;
  status?: string;
  type?: string;
}): Promise<PaginatedData<Loan>> => {
  try {
    const { data } = await apiClient.get<ApiResponse<PaginatedData<Loan>>>(
      '/loans',
      { params },
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get loans for the current organisation
 */
export const findLoansByOrganisation = async (): Promise<Loan[]> => {
  try {
    const { data } = await apiClient.get<ApiResponse<Loan[]>>(
      '/loans/organisation',
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get loans for a specific member
 */
export const findLoansByMember = async (memberId: string): Promise<Loan[]> => {
  try {
    const { data } = await apiClient.get<ApiResponse<Loan[]>>(
      `/loans/member/${memberId}`,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get a single loan by ID
 */
export const findLoanById = async (loanId: string): Promise<Loan> => {
  try {
    const { data } = await apiClient.get<ApiResponse<Loan>>(`/loans/${loanId}`);
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Update loan details (Patch)
 */
export const updateLoan = async (
  loanId: string,
  values: UpdateLoanFormValues,
): Promise<Loan> => {
  try {
    const { data } = await apiClient.patch(`/loans/${loanId}`, values);
    return data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get repayment schedule for a loan
 */
export const getRepaymentSchedule = async (
  loanId: string,
): Promise<LoanRepayment[]> => {
  try {
    const { data } = await apiClient.get<ApiResponse<LoanRepayment[]>>(
      `/loans/${loanId}/repayments`,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Approve a loan
 */
export const approveLoan = async (
  loanId: string,
  payload: ApproveLoanPayload,
): Promise<void> => {
  try {
    await apiClient.post(`/loans/${loanId}/approve`, payload);
  } catch (error) {
    throw error;
  }
};

/**
 * Reject a loan
 */
export const rejectLoan = async (
  loanId: string,
  payload: RejectLoanPayload,
): Promise<void> => {
  try {
    await apiClient.post(`/loans/${loanId}/reject`, payload);
  } catch (error) {
    throw error;
  }
};

/**
 * Disburse a loan
 */
export const disburseLoan = async (loanId: string): Promise<void> => {
  try {
    await apiClient.post(`/loans/${loanId}/disburse`);
  } catch (error) {
    throw error;
  }
};

/**
 * Repay part or all of a loan
 */
export const repayLoan = async (
  loanId: string,
  payload: RepayLoanPayload,
): Promise<void> => {
  try {
    await apiClient.post(`/loans/${loanId}/repay`, payload);
  } catch (error) {
    throw error;
  }
};
