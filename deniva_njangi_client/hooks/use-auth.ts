import { useMutation } from '@tanstack/react-query';
import {
  clearDemoOtpHint,
  memberLogin,
  memberVerify,
  orgLogin,
  orgVerification,
  platformLogin,
  setAuthToken,
  setDemoOtpHint,
  setOfficialMeta,
  setOrgMeta,
  setPlatformMeta,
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
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(
          error?.response?.data?.message || 'Platform login failed',
        );
      },
    });

  const useMemberLogin = () =>
    useMutation({
      mutationFn: (values: LoginFormValues) => memberLogin(values),
      onSuccess: (data, variables) => {
        if (data?.demoMode && data?.demoOtp) {
          setDemoOtpHint(variables.identifier, data.demoOtp);
          toast.success(
            `Verification code sent (Demo OTP: ${data.demoOtp})`,
          );
        } else {
          clearDemoOtpHint();
          toast.success('OTP generated! Please check your email or phone.');
        }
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
        clearDemoOtpHint();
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
      onSuccess: (data, variables) => {
        if (data?.demoMode && data?.demoOtp) {
          setDemoOtpHint(variables.slug, data.demoOtp);
          toast.success(
            `Verification code ready (Demo OTP: ${data.demoOtp})`,
          );
        } else {
          clearDemoOtpHint();
          toast.success(
            'Verification code sent to the organization admin email.',
          );
        }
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
        clearDemoOtpHint();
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
    usePlatformLogin,
    useMemberLogin,
    useMemberVerify,
    useOrgLogin,
    useOrgVerify,
  };
};
