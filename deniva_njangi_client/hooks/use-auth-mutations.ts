import { useMutation } from '@tanstack/react-query';
import { requestPasswordOtp, setPassword } from '@/services/auth';
import { AxiosError } from 'axios';
import { toast } from 'sonner';

export const useAuthMutations = () => {
  const useRequestPasswordOtp = () =>
    useMutation({
      mutationFn: (values: { identifier: string }) =>
        requestPasswordOtp(values),
      onSuccess: () => {
        toast.success('OTP sent successfully');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Failed to send OTP');
      },
    });

  const useSetPassword = () =>
    useMutation({
      mutationFn: (values: {
        identifier: string;
        code: string;
        password: string;
      }) => setPassword(values),
      onSuccess: () => {
        toast.success('Password set successfully');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Failed to set password');
      },
    });

  return {
    useRequestPasswordOtp,
    useSetPassword,
  };
};
