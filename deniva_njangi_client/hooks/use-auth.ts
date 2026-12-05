import { useMutation } from '@tanstack/react-query';
import {
  memberLogin,
  orgLogin,
  platformLogin,
  setOfficialMeta,
  setAuthToken,
  setOrgMeta,
  setPlatformMeta,
} from '@/services/auth';
import { LoginFormValues, OrgLoginFormValues } from '@/lib/schemas/index.schema';
import { toast } from 'sonner';
import axios from 'axios';
import { useRouter } from 'next/navigation';

const authErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

export const useAuth = () => {
  const router = useRouter();

  const usePlatformLogin = () =>
    useMutation({
      mutationFn: (values: { email: string; password: string }) =>
        platformLogin(values),
      onSuccess: (data) => {
        setAuthToken(data.access_token);
        setPlatformMeta(data.user);
        toast.success(`Signed in as ${data.user.name}`);
        router.push('/platform');
      },
      onError: (error) =>
        toast.error(authErrorMessage(error, 'Platform sign-in failed')),
    });

  const useMemberLogin = () =>
    useMutation({
      mutationFn: (values: LoginFormValues) => memberLogin(values),
      onSuccess: (data) => {
        setAuthToken(data.access_token);
        toast.success(`Welcome back, ${data.user.name}`);
        router.push('/portal');
      },
      onError: (error) => toast.error(authErrorMessage(error, 'Sign-in failed')),
    });

  const useOrgLogin = () =>
    useMutation({
      mutationFn: (values: OrgLoginFormValues) => orgLogin(values),
      onSuccess: (data) => {
        setAuthToken(data.access_token);
        setOrgMeta(data.organisation);
        setOfficialMeta(data.official);
        toast.success(`Welcome to ${data.organisation.name}!`);
        window.location.replace('/app');
      },
      onError: (error) => toast.error(authErrorMessage(error, 'Sign-in failed')),
    });

  return {
    usePlatformLogin,
    useMemberLogin,
    useOrgLogin,
  };
};
