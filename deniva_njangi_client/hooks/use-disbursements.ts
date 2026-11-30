import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  findAllDisbursementRules,
  createDisbursementRule,
  calculateDisbursement,
  updateDisbursementRule,
  deleteDisbursementRule,
} from '@/services/disbursement.service';
import {
  CreateDisbursementRuleValues,
  CalculateDisbursementValues,
} from '@/lib/schemas/index.schema';
import { toast } from 'sonner';
import { AxiosError } from 'axios';

export const useDisbursements = () => {
  const queryClient = useQueryClient();

  // Queries
  const useAllRules = (organisationId: string) =>
    useQuery({
      queryKey: ['disbursement-rules', organisationId],
      queryFn: () => findAllDisbursementRules(organisationId),
      enabled: !!organisationId,
    });

  // Mutations
  const useCreateRule = () =>
    useMutation({
      mutationFn: (values: CreateDisbursementRuleValues) =>
        createDisbursementRule(values),
      onSuccess: (data) => {
        queryClient.invalidateQueries({
          queryKey: ['disbursement-rules', data.organisationId],
        });
        toast.success('Disbursement rule created');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Failed to create rule');
      },
    });

  const useCalculateDisbursement = () =>
    useMutation({
      mutationFn: (values: CalculateDisbursementValues) =>
        calculateDisbursement(values),
      onSuccess: () => {
        toast.success('Disbursement calculated');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Calculation failed');
      },
    });

  const useUpdateRule = () =>
    useMutation({
      mutationFn: ({
        id,
        values,
      }: {
        id: string;
        values: Partial<CreateDisbursementRuleValues>;
      }) => updateDisbursementRule(id, values),
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: ['disbursement-rules'],
        });
        toast.success('Disbursement rule updated');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Failed to update rule');
      },
    });

  const useDeleteRule = () =>
    useMutation({
      mutationFn: (id: string) => deleteDisbursementRule(id),
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: ['disbursement-rules'],
        });
        toast.success('Disbursement rule deleted');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Failed to delete rule');
      },
    });

  return {
    useAllRules,
    useCreateRule,
    useUpdateRule,
    useDeleteRule,
    useCalculateDisbursement,
  };
};
