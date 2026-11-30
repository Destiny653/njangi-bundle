import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  findAllTransactions,
  findTransactionById,
  createDeposit,
  createWithdrawal,
  createTransactionByReference,
  createBulkTransactions,
  updateTransaction,
  createTransaction,
  createContribution,
} from '@/services/transaction.service';
import {
  UpdateTransactionFormValues,
  TransactionQueryValues,
  CreateTransactionRequestValues,
} from '@/lib/schemas/index.schema';
import { toast } from 'sonner';
import { AxiosError } from 'axios';

export const useTransactions = () => {
  const queryClient = useQueryClient();

  // Queries
  const useAllTransactions = (query: TransactionQueryValues) =>
    useQuery({
      queryKey: ['transactions', query],
      queryFn: () => findAllTransactions(query),
    });

  const useTransactionById = (id: string) =>
    useQuery({
      queryKey: ['transactions', id],
      queryFn: () => findTransactionById(id),
      enabled: !!id,
    });

  // Mutations
  const useCreateDeposit = () =>
    useMutation({
      mutationFn: (values: CreateTransactionRequestValues) =>
        createDeposit(values),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['accounts'] });
        toast.success('Deposit successful');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Deposit failed');
      },
    });

  const useCreateWithdrawal = () =>
    useMutation({
      mutationFn: (values: CreateTransactionRequestValues) =>
        createWithdrawal(values),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['accounts'] });
        toast.success('Withdrawal successful');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Withdrawal failed');
      },
    });

  const useCreateContribution = () =>
    useMutation({
      mutationFn: (values: CreateTransactionRequestValues) =>
        createContribution(values),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['accounts'] });
        queryClient.invalidateQueries({ queryKey: ['sessions'] });
        toast.success('Contribution recorded successfully');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Contribution failed');
      },
    });

  const useCreateByReference = () =>
    useMutation({
      mutationFn: (values: {
        referenceCode: string;
        amount: string;
        channel: string;
        notes?: string;
      }) => createTransactionByReference(values),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['accounts'] });
        toast.success('Transaction successful');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Transaction failed');
      },
    });

  const useCreateBulk = () =>
    useMutation({
      mutationFn: (transactions: unknown[]) =>
        createBulkTransactions(transactions),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['accounts'] });
        toast.success('Bulk transactions created');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Bulk creation failed');
      },
    });

  const useUpdateTransaction = () =>
    useMutation({
      mutationFn: ({
        id,
        values,
      }: {
        id: string;
        values: UpdateTransactionFormValues;
      }) => updateTransaction(id, values),
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['transactions', data.id] });
        toast.success('Transaction updated');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Update failed');
      },
    });

  const useCreateTransaction = () =>
    useMutation({
      mutationFn: (values: CreateTransactionRequestValues) =>
        createTransaction(values),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['accounts'] });
        queryClient.invalidateQueries({ queryKey: ['sessions'] });
        toast.success('Transaction recorded successfully');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(
          error?.response?.data?.message || 'Failed to create transaction',
        );
      },
    });

  return {
    useAllTransactions,
    useTransactionById,
    useCreateDeposit,
    useCreateWithdrawal,
    useCreateByReference,
    useCreateBulk,
    useUpdateTransaction,
    useCreateTransaction,
    useCreateContribution,
  };
};
