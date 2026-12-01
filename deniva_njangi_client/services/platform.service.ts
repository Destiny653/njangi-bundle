import apiClient from '@/lib/axios';
import { ApiResponse } from '@/types/api';

export interface PlatformOverview {
  totals: {
    organisations: number;
    users: number;
    members: number;
    platformAdmins: number;
    transactions: number;
    loans: number;
    suspendedOrgs: number;
    restrictedOrgs: number;
    activeSubscriptions?: number;
    mrr?: number;
    openSupportTickets?: number;
  };
  recentOrganisations: {
    id: string;
    name: string;
    slug: string;
    category?: string;
    accessStatus: string;
    createdAt: string;
  }[];
  recentActivity: {
    id: string;
    action: string;
    targetType: string;
    targetId?: string;
    details?: Record<string, unknown>;
    createdAt: string;
    actorName?: string;
  }[];
}

export interface PlatformOrganisationItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  currency: string;
  accessStatus: 'active' | 'restricted' | 'suspended' | 'archived';
  accessReason?: string | null;
  createdAt: string;
  isDemo?: boolean;
  memberCount: number;
  loanCount: number;
  transactionCount: number;
}

export interface SubscriptionPlan {
  id: string;
  code: string;
  name: string;
  description?: string;
  monthlyPrice: string;
  annualPrice: string;
  currency: string;
  maxMembers: number;
  maxFunds: number;
  features: string[];
  isActive: boolean;
}

export const platformService = {
  getMe: async () => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/platform/me',
    );
    return data.data;
  },

  getOverview: async (): Promise<PlatformOverview> => {
    const { data } = await apiClient.get<ApiResponse<PlatformOverview>>(
      '/platform/overview',
    );
    return data.data;
  },

  listOrganisations: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    accessStatus?: string;
  }) => {
    const { data } = await apiClient.get<
      ApiResponse<{
        data: PlatformOrganisationItem[];
        total: number;
        page: number;
        limit: number;
      }>
    >('/platform/organisations', { params });
    return data.data;
  },

  getOrganisation: async (id: string) => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      `/platform/organisations/${id}`,
    );
    return data.data;
  },

  updateOrgAccess: async (
    id: string,
    payload: { accessStatus: string; reason?: string },
  ) => {
    const { data } = await apiClient.patch<
      ApiResponse<Record<string, unknown>>
    >(`/platform/organisations/${id}/access`, payload);
    return data.data;
  },

  listPlans: async (): Promise<SubscriptionPlan[]> => {
    const { data } = await apiClient.get<ApiResponse<SubscriptionPlan[]>>(
      '/platform/plans',
    );
    return data.data;
  },

  upsertPlan: async (payload: Partial<SubscriptionPlan>) => {
    const { data } = await apiClient.post<ApiResponse<SubscriptionPlan>>(
      '/platform/plans',
      payload,
    );
    return data.data;
  },

  listSubscriptions: async () => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/platform/subscriptions');
    return data.data;
  },

  assignSubscription: async (
    orgId: string,
    payload: { planCode: string; billingCycle?: string; status?: string },
  ) => {
    const { data } = await apiClient.patch<
      ApiResponse<Record<string, unknown>>
    >(`/platform/subscriptions/${orgId}`, payload);
    return data.data;
  },

  listUsers: async (search?: string) => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/platform/users', { params: search ? { search } : undefined });
    return data.data;
  },

  updateUser: async (
    id: string,
    payload: { status?: string; platformRole?: string },
  ) => {
    const { data } = await apiClient.patch<
      ApiResponse<Record<string, unknown>>
    >(`/platform/users/${id}`, payload);
    return data.data;
  },

  listTransactions: async () => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/platform/transactions',
    );
    return data.data;
  },

  getMonitoring: async () => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/platform/monitoring',
    );
    return data.data;
  },

  listSupportTickets: async () => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/platform/support');
    return data.data;
  },

  updateSupportTicket: async (
    id: string,
    payload: { status?: string; resolutionNotes?: string; priority?: string },
  ) => {
    const { data } = await apiClient.patch<
      ApiResponse<Record<string, unknown>>
    >(`/platform/support/${id}`, payload);
    return data.data;
  },

  broadcastNotification: async (payload: {
    title: string;
    message: string;
    organisationId?: string;
  }) => {
    const { data } = await apiClient.post<ApiResponse<Record<string, unknown>>>(
      '/platform/notifications/broadcast',
      payload,
    );
    return data.data;
  },

  getSettings: async () => {
    const { data } = await apiClient.get<
      ApiResponse<Record<string, unknown>[]>
    >('/platform/settings');
    return data.data;
  },

  updateSetting: async (payload: {
    key: string;
    value: Record<string, unknown>;
  }) => {
    const { data } = await apiClient.patch<
      ApiResponse<Record<string, unknown>>
    >('/platform/settings', payload);
    return data.data;
  },

  listActivity: async (page = 1, limit = 25) => {
    const { data } = await apiClient.get<ApiResponse<Record<string, unknown>>>(
      '/platform/activity',
      { params: { page, limit } },
    );
    return data.data;
  },
};
