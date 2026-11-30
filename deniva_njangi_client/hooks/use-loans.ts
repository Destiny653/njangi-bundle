import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createLoan,
  findAllLoans,
  findLoansByOrganisation,
  findLoansByMember,
  findLoanById,
  updateLoan,
  getRepaymentSchedule,
  approveLoan,
  rejectLoan,
  disburseLoan,
  repayLoan,
} from '@/services/loan.service';
import {
  CreateLoanFormValues,
  UpdateLoanFormValues,
  ApproveLoanPayload,
  RejectLoanPayload,
  RepayLoanPayload,
} from '@/lib/schemas/index.schema';
import { toast } from 'sonner';
import { AxiosError } from 'axios';

// --- Queries ---

export const useAllLoans = (params: {
  page?: number;
  limit?: number;
  memberId?: string;
  fundId?: string;
  status?: string;
  type?: string;
}) =>
  useQuery({
    queryKey: ['loans', params],
    queryFn: () => findAllLoans(params),
  });

export const useLoansByOrganisation = () =>
  useQuery({
    queryKey: ['loans', 'organisation'],
    queryFn: () => findLoansByOrganisation(),
  });

export const useLoansByMember = (memberId: string) =>
  useQuery({
    queryKey: ['loans', 'member', memberId],
    queryFn: () => findLoansByMember(memberId),
    enabled: !!memberId,
  });

export const useLoanById = (loanId: string) =>
  useQuery({
    queryKey: ['loan', loanId],
    queryFn: () => findLoanById(loanId),
    enabled: !!loanId,
  });

export const useRepaymentSchedule = (loanId: string) =>
  useQuery({
    queryKey: ['loan', loanId, 'repayments'],
    queryFn: () => getRepaymentSchedule(loanId),
    enabled: !!loanId,
  });

// --- Mutations ---

export const useCreateLoan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: CreateLoanFormValues) => createLoan(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loans'] });
      toast.success('Loan application submitted successfully');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(
        error?.response?.data?.message || 'Failed to submit loan application',
      );
    },
  });
};

export const useUpdateLoan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      loanId,
      values,
    }: {
      loanId: string;
      values: UpdateLoanFormValues;
    }) => updateLoan(loanId, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loans'] });
      queryClient.invalidateQueries({ queryKey: ['loan'] });
      toast.success('Loan updated successfully');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(error?.response?.data?.message || 'Failed to update loan');
    },
  });
};

export const useApproveLoan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      loanId,
      payload,
    }: {
      loanId: string;
      payload: ApproveLoanPayload;
    }) => approveLoan(loanId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loans'] });
      queryClient.invalidateQueries({ queryKey: ['loan'] });
      toast.success('Loan approved successfully');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(error?.response?.data?.message || 'Failed to approve loan');
    },
  });
};

export const useRejectLoan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      loanId,
      payload,
    }: {
      loanId: string;
      payload: RejectLoanPayload;
    }) => rejectLoan(loanId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loans'] });
      queryClient.invalidateQueries({ queryKey: ['loan'] });
      toast.success('Loan rejected');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(error?.response?.data?.message || 'Failed to reject loan');
    },
  });
};

export const useDisburseLoan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (loanId: string) => disburseLoan(loanId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loans'] });
      queryClient.invalidateQueries({ queryKey: ['loan'] });
      toast.success('Loan disbursed successfully');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(error?.response?.data?.message || 'Failed to disburse loan');
    },
  });
};

export const useRepayLoan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      loanId,
      payload,
    }: {
      loanId: string;
      payload: RepayLoanPayload;
    }) => repayLoan(loanId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loans'] });
      queryClient.invalidateQueries({ queryKey: ['loan'] });
      queryClient.invalidateQueries({ queryKey: ['loan', 'repayments'] });
      toast.success('Repayment successful');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(error?.response?.data?.message || 'Failed to make repayment');
    },
  });
};

export const useLoans = () => {
  return {
    useAllLoans,
    useLoansByOrganisation,
    useLoansByMember,
    useLoanById,
    useRepaymentSchedule,
    useCreateLoan,
    useUpdateLoan,
    useApproveLoan,
    useRejectLoan,
    useDisburseLoan,
    useRepayLoan,
  };
};
