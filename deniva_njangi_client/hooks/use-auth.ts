import { useMutation } from '@tanstack/react-query';
import {
  memberLogin,
  memberVerify,
  orgLogin,
  orgVerification,
  setAuthToken,
  setOfficialMeta,
  setOrgMeta,
} from '@/services/auth';
import {
  LoginFormValues,
  MemberVerificationFormValues,
  OrgLoginFormValues,
  OrgVerificationFormValues,
} from '@/lib/schemas/index.schema';
import { toast } from 'sonner';
import { AxiosError } from 'axios';
import { useRouter } from 'next/navigation';

import { useOrg } from '@/contexts/org-context';

export const useAuth = () => {
  const router = useRouter();
  let orgContext: ReturnType<typeof useOrg> | undefined;
  try {
    // eslint-disable-next-line
    orgContext = useOrg();
  } catch {
    // Ignore error if used outside provider
  }

  const useMemberLogin = () =>
    useMutation({
      mutationFn: (values: LoginFormValues) => memberLogin(values),
      onSuccess: (data, variables) => {
        toast.success('OTP generated! Please check your identifier.');
        const encodedIdentifier = encodeURIComponent(variables.identifier);
        router.push(`/verify?identifier=${encodedIdentifier}`);
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Login failed');
      },
    });

  const useMemberVerify = () =>
    useMutation({
      mutationFn: (values: MemberVerificationFormValues) =>
        memberVerify(values),
      onSuccess: (data) => {
        setAuthToken(data.access_token);
        toast.success(`Welcome back, ${data.user.name}`);
        router.push('/portal');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Verification failed');
      },
    });

  const useOrgLogin = () =>
    useMutation({
      mutationFn: (values: OrgLoginFormValues) => orgLogin(values),
      onSuccess: () => {
        toast.success('Verification code sent to the organization admin email.');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Login failed');
      },
    });

  const useOrgVerify = () =>
    useMutation({
      mutationFn: (values: OrgVerificationFormValues) =>
        orgVerification(values),
      onSuccess: (data) => {
        setAuthToken(data.access_token);
        setOrgMeta(data.organisation);
        setOfficialMeta(data.official);
        toast.success(`Welcome to ${data.organisation.name}!`);

        window.location.replace('/app');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Verification failed');
      },
    });

  return {
    useMemberLogin,
    useMemberVerify,
    useOrgLogin,
    useOrgVerify,
  };
};
