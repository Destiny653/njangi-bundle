import { useQuery, useMutation } from '@tanstack/react-query';
import reportService from '@/services/report.service';
import { GenerateReportPayload } from '@/types/report';
import { toast } from 'sonner';

export const useReports = () => {
  /**
   * Hook for fetching report dashboard metrics
   */
  const useReportDashboard = () => {
    return useQuery({
      queryKey: ['report-dashboard'],
      queryFn: () => reportService.getDashboardMetrics(),
      staleTime: 5 * 60 * 1000, // 5 minutes
    });
  };

  /**
   * Hook for fetching user-specific individual report dashboard metrics
   */
  const useUserReportDashboard = (orgId: string) => {
    return useQuery({
      queryKey: ['user-report-dashboard', orgId],
      queryFn: () => reportService.getUserDashboardMetrics(orgId),
      staleTime: 5 * 60 * 1000,
      enabled: !!orgId,
    });
  };

  /**
   * Hook for generating a new report
   */
  const useGenerateReport = () => {
    return useMutation({
      mutationFn: (payload: GenerateReportPayload) =>
        reportService.generateReport(payload),
      onSuccess: () => {
        toast.success('Report generation started successfully');
        // Invalidate relevant queries if needed
      },
      onError: (error: unknown) => {
        const err = error as { response?: { data?: { message?: string } } };
        toast.error(
          err.response?.data?.message ||
            'Failed to generate report. Please try again.',
        );
      },
    });
  };

  return {
    useReportDashboard,
    useUserReportDashboard,
    useGenerateReport,
  };
};
