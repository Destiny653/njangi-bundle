import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  findAllSessions,
  findSessionById,
  generateSessions,
  updateSession,
  assignSessionBeneficiary,
  startSession,
  completeSession,
  cancelSession,
  removeSession,
} from '@/services/session.service';
import { toast } from 'sonner';
import { AxiosError } from 'axios';

export const useSessions = () => {
  const queryClient = useQueryClient();

  // Queries
  const useAllSessions = (
    page = 1,
    limit = 10,
    duration?: string,
    fundId?: string,
  ) =>
    useQuery({
      queryKey: ['sessions', { duration, page, limit, fundId }],
      queryFn: () => findAllSessions(page, limit, duration, fundId),
    });

  const useSessionById = (id: string) =>
    useQuery({
      queryKey: ['sessions', 'detail', id],
      queryFn: () => findSessionById(id),
      enabled: !!id,
    });

  // Mutations
  const useGenerateSessions = () =>
    useMutation({
      mutationFn: (
        values: import('@/lib/schemas/index.schema').GenerateSessionFormValues,
      ) => generateSessions(values),
      onSuccess: () => {
        // We don't have organisationId in variables anymore, but usually we just invalidate 'sessions' generally
        queryClient.invalidateQueries({
          queryKey: ['sessions'],
        });
        toast.success('Sessions generated successfully');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(
          error?.response?.data?.message || 'Failed to generate sessions',
        );
      },
    });

  const useUpdateSession = () =>
    useMutation({
      mutationFn: ({ id, values }: { id: string; values: unknown }) =>
        updateSession(id, values),
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['sessions'] });
        queryClient.invalidateQueries({
          queryKey: ['sessions', 'detail', data.id],
        });
        toast.success('Session updated successfully');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(
          error?.response?.data?.message || 'Failed to update session',
        );
      },
    });

  const useAssignBeneficiary = () =>
    useMutation({
      mutationFn: ({
        id,
        values,
      }: {
        id: string;
        values: { memberId: string; payoutAmount?: number };
      }) => assignSessionBeneficiary(id, values),
      onSuccess: (data) => {
        queryClient.invalidateQueries({
          queryKey: ['sessions', 'detail', data.id],
        });
        toast.success('Beneficiary assigned successfully');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(
          error?.response?.data?.message || 'Failed to assign beneficiary',
        );
      },
    });

  const useStartSession = () =>
    useMutation({
      mutationFn: (id: string) => startSession(id),
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['sessions'] });
        queryClient.invalidateQueries({
          queryKey: ['sessions', 'detail', data.id],
        });
        toast.success('Session started');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(
          error?.response?.data?.message || 'Failed to start session',
        );
      },
    });

  const useCompleteSession = () =>
    useMutation({
      mutationFn: (id: string) => completeSession(id),
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['sessions'] });
        queryClient.invalidateQueries({
          queryKey: ['sessions', 'detail', data.id],
        });
        toast.success('Session completed');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(
          error?.response?.data?.message || 'Failed to complete session',
        );
      },
    });

  const useCancelSession = () =>
    useMutation({
      mutationFn: (id: string) => cancelSession(id),
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['sessions'] });
        queryClient.invalidateQueries({
          queryKey: ['sessions', 'detail', data.id],
        });
        toast.success('Session cancelled');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(
          error?.response?.data?.message || 'Failed to cancel session',
        );
      },
    });

  const useRemoveSession = () =>
    useMutation({
      mutationFn: (id: string) => removeSession(id),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['sessions'] });
        toast.success('Session removed');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(
          error?.response?.data?.message || 'Failed to remove session',
        );
      },
    });

  return {
    useAllSessions,
    useSessionById,
    useGenerateSessions,
    useUpdateSession,
    useAssignBeneficiary,
    useStartSession,
    useCompleteSession,
    useCancelSession,
    useRemoveSession,
  };
};
