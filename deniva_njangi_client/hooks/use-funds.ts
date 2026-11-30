import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createFund,
  findAllFunds,
  findFundById,
  updateFund,
  deleteFund,
} from '@/services/fund.service';
import { generateSessions } from '@/services/session.service';
import {
  CreateFundFormValues,
  UpdateFundFormValues,
  GenerateSessionFormValues,
} from '@/lib/schemas/index.schema';
import { toast } from 'sonner';
import { AxiosError } from 'axios';

// Queries
export const useAllFunds = (
  organisationId: string,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: ['funds', organisationId],
    queryFn: () => findAllFunds(organisationId),
    enabled: !!organisationId && (options?.enabled ?? true),
  });

export const useFundById = (id: string) =>
  useQuery({
    queryKey: ['fund', id],
    queryFn: () => findFundById(id),
    enabled: !!id,
  });

// Mutations
export const useCreateFund = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: CreateFundFormValues) => createFund(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funds'] });
      toast.success('Fund created successfully');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(error?.response?.data?.message || 'Failed to create fund');
    },
  });
};

export const useUpdateFund = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: string;
      values: UpdateFundFormValues;
    }) => updateFund(id, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funds'] });
      toast.success('Fund updated successfully');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(error?.response?.data?.message || 'Failed to update fund');
    },
  });
};

export const useGenerateSessions = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: GenerateSessionFormValues) => generateSessions(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('Sessions generated successfully');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(
        error?.response?.data?.message || 'Failed to generate sessions',
      );
    },
  });
};

export const useDeleteFund = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteFund(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funds'] });
      toast.success('Fund deleted successfully');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(error?.response?.data?.message || 'Failed to delete fund');
    },
  });
};

export const useFunds = () => {
  return {
    useAllFunds,
    useFundById,
    useCreateFund,
    useUpdateFund,
    useGenerateSessions,
    useDeleteFund,
  };
};
