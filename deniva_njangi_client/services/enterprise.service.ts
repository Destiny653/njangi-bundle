import apiClient from '@/lib/axios';
import { ApiResponse } from '@/types/api';

const orgParam = (orgId?: string) => (orgId ? { orgId } : undefined);

export const enterpriseService = {
  // Savings
  listSavingsProducts: async (orgId?: string) => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/savings/products', { params: orgParam(orgId) });
    return data.data;
  },
  createSavingsProduct: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      '/savings/products',
      payload,
    );
    return data.data;
  },
  listSavingsAccounts: async (orgId?: string, memberId?: string) => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/savings/accounts', { params: { ...orgParam(orgId), memberId } });
    return data.data;
  },
  savingsDeposit: async (payload: Record<string, unknown>, orgId?: string) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      '/savings/deposit',
      { ...payload, ...(orgId ? { organisationId: orgId } : {}) },
    );
    return data.data;
  },
  savingsWithdraw: async (payload: Record<string, unknown>, orgId?: string) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      '/savings/withdraw',
      { ...payload, ...(orgId ? { organisationId: orgId } : {}) },
    );
    return data.data;
  },
  savingsTransfer: async (payload: Record<string, unknown>, orgId?: string) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      '/savings/transfer',
      { ...payload, ...(orgId ? { organisationId: orgId } : {}) },
    );
    return data.data;
  },

  // Njangi
  listNjangiCycles: async (orgId?: string) => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/njangi/cycles', { params: orgParam(orgId) });
    return data.data;
  },
  getNjangiCycleDetail: async (cycleId: string, orgId?: string) => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      `/njangi/cycles/${cycleId}`,
      { params: orgParam(orgId) },
    );
    return data.data;
  },
  createNjangiCycle: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      '/njangi/cycles',
      payload,
    );
    return data.data;
  },
  assignNjangiBeneficiary: async (
    sessionId: string,
    beneficiaryMemberId: string,
  ) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      `/njangi/sessions/${sessionId}/beneficiary`,
      { beneficiaryMemberId },
    );
    return data.data;
  },
  contributeNjangiSession: async (
    sessionId: string,
    payload: Record<string, unknown>,
    orgId?: string,
  ) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      `/njangi/sessions/${sessionId}/contribute`,
      { ...payload, ...(orgId ? { organisationId: orgId } : {}) },
    );
    return data.data;
  },
  payoutNjangiSession: async (
    sessionId: string,
    payload: Record<string, unknown>,
  ) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      `/njangi/sessions/${sessionId}/payout`,
      payload,
    );
    return data.data;
  },

  // Loans Extended
  listLoanProducts: async (orgId?: string) => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/loans/products', { params: orgParam(orgId) });
    return data.data;
  },
  createLoanProduct: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      '/loans/products',
      payload,
    );
    return data.data;
  },
  previewLoan: async (payload: Record<string, unknown>, orgId?: string) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      '/loans/preview',
      { ...payload, ...(orgId ? { organisationId: orgId } : {}) },
    );
    return data.data;
  },
  getLoanMonitoring: async () => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/loans/monitoring',
    );
    return data.data;
  },
  getMemberLoans: async (memberId: string, orgId?: string) => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >(`/loans/member/${memberId}`, { params: orgParam(orgId) });
    return data.data;
  },
  applyForLoan: async (payload: Record<string, unknown>, orgId?: string) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      '/loans',
      { ...payload, ...(orgId ? { organisationId: orgId } : {}) },
    );
    return data.data;
  },
  repayLoanMember: async (
    loanId: string,
    payload: Record<string, unknown>,
    orgId?: string,
  ) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      `/loans/${loanId}/repay`,
      { ...payload, ...(orgId ? { organisationId: orgId } : {}) },
    );
    return data.data;
  },
  getLoanRepaymentSchedule: async (loanId: string, orgId?: string) => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >(`/loans/${loanId}/repayments`, { params: orgParam(orgId) });
    return data.data;
  },
  respondGuarantor: async (
    loanId: string,
    payload: { decision: 'accepted' | 'rejected'; notes?: string },
    orgId?: string,
  ) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      `/loans/${loanId}/guarantor-respond`,
      { ...payload, ...(orgId ? { organisationId: orgId } : {}) },
    );
    return data.data;
  },

  // Accounting
  getChartOfAccounts: async () => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/accounting/coa');
    return data.data;
  },
  createGlAccount: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      '/accounting/coa',
      payload,
    );
    return data.data;
  },
  listJournals: async (page = 1, limit = 25) => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/accounting/journals',
      { params: { page, limit } },
    );
    return data.data;
  },
  postManualJournal: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      '/accounting/journals',
      payload,
    );
    return data.data;
  },
  reverseJournal: async (id: string, reason?: string) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      `/accounting/journals/${id}/reverse`,
      { reason },
    );
    return data.data;
  },
  getTrialBalance: async () => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/accounting/trial-balance',
    );
    return data.data;
  },
  getGeneralLedger: async (accountId?: string) => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/accounting/general-ledger', {
      params: accountId ? { accountId } : undefined,
    });
    return data.data;
  },
  listPeriods: async () => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/accounting/periods');
    return data.data;
  },
  createPeriod: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      '/accounting/periods',
      payload,
    );
    return data.data;
  },
  closePeriod: async (id: string) => {
    const { data } = await apiClient.patch<
      ApiResponse<Record<string, unknown>>
    >(`/accounting/periods/${id}/close`);
    return data.data;
  },
  reopenPeriod: async (id: string) => {
    const { data } = await apiClient.patch<
      ApiResponse<Record<string, unknown>>
    >(`/accounting/periods/${id}/reopen`);
    return data.data;
  },

  // Approvals & Automation
  listApprovals: async (status?: string) => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/approvals', { params: status ? { status } : undefined });
    return data.data;
  },
  reviewApproval: async (
    id: string,
    payload: { decision: 'approved' | 'rejected'; notes?: string },
  ) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      `/approvals/${id}/review`,
      payload,
    );
    return data.data;
  },
  listAutomationRuns: async () => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/automation/runs');
    return data.data;
  },
  runAutomationNow: async () => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      '/automation/run',
    );
    return data.data;
  },

  // Activity, Search, Documents, Extended Reports
  listActivity: async (params?: {
    entityType?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/activity',
      { params },
    );
    return data.data;
  },
  globalSearch: async (q: string) => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/search',
      { params: { q } },
    );
    return data.data;
  },
  listDocuments: async (orgId?: string) => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/documents', { params: orgParam(orgId) });
    return data.data;
  },
  reverseTransaction: async (id: string, reason?: string) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      `/transactions/${id}/reverse`,
      { reason },
    );
    return data.data;
  },
  exportTransactionsCsv: async () => {
    const { data } = await apiClient.get<string>('/transactions/export', {
      responseType: 'text',
    });
    return data;
  },

  // Reports
  getIncomeStatement: async () => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/reports/income-statement',
    );
    return data.data;
  },
  getBalanceSheet: async () => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/reports/balance-sheet',
    );
    return data.data;
  },
  getCashFlow: async () => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/reports/cash-flow',
    );
    return data.data;
  },
  getLoanAgingReport: async () => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/reports/loan-aging',
    );
    return data.data;
  },
  getSavingsReport: async () => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/reports/savings',
    );
    return data.data;
  },
  getNjangiReport: async () => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/reports/njangi');
    return data.data;
  },
  exportReportCsv: async (reportType: string) => {
    const { data } = await apiClient.get<string>(
      `/reports/export/${reportType}`,
      { responseType: 'text' },
    );
    return data;
  },
};
