import apiClient from '@/lib/axios';
import { ApiResponse } from '@/types/api';
import {
  DashboardMetrics,
  UserDashboardMetrics,
  GenerateReportPayload,
  ReportGenerationResponse,
} from '@/types/report';

/**
 * Report Service
 */
export const reportService = {
  /**
   * Get current user's organization dashboard report metrics (Admin View)
   */
  getDashboardMetrics: async (): Promise<DashboardMetrics> => {
    try {
      const { data } = await apiClient.get<ApiResponse<DashboardMetrics>>(
        '/reports/dashboard/organisation',
      );
      return data.data;
    } catch (error) {
      console.error('Error fetching dashboard metrics:', error);
      throw error;
    }
  },

  /**
   * Get current user's individual dashboard report metrics (User View)
   */
  getUserDashboardMetrics: async (
    orgId: string,
  ): Promise<UserDashboardMetrics> => {
    try {
      const { data } = await apiClient.get<ApiResponse<UserDashboardMetrics>>(
        `/reports/dashboard/member?orgId=${orgId}`,
      );
      return data.data;
    } catch (error) {
      console.error('Error fetching user dashboard metrics:', error);
      throw error;
    }
  },

  /**
   * Generate and save a new detailed report for current organization
   */
  generateReport: async (
    payload: GenerateReportPayload,
  ): Promise<ReportGenerationResponse> => {
    try {
      const { data } = await apiClient.post<
        ApiResponse<ReportGenerationResponse>
      >('/reports/generate/me', payload);
      return data.data;
    } catch (error) {
      console.error('Error generating report:', error);
      throw error;
    }
  },
};

export default reportService;
