import apiClient from '@/lib/axios';
import {
  LoginFormValues,
  OrgLoginFormValues,
  MemberVerifyResponse,
  OrgVerifyResponse,
  PlatformLoginResponse,
} from '@/lib/schemas/index.schema';
import { ApiResponse } from '@/types/api';
import axios from 'axios';

export const platformLogin = async (values: {
  email: string;
  password: string;
}): Promise<PlatformLoginResponse> => {
  return signInWithNeonAuth<PlatformLoginResponse>({
    ...values,
    context: 'platform',
  });
};

export const memberLogin = async (
  values: LoginFormValues,
): Promise<MemberVerifyResponse> =>
  signInWithNeonAuth<MemberVerifyResponse>({
    email: values.identifier,
    password: values.passcode,
    context: 'member',
  });

export const orgLogin = async (
  values: OrgLoginFormValues,
): Promise<OrgVerifyResponse> =>
  signInWithNeonAuth<OrgVerifyResponse>({
    email: values.email,
    password: values.passcode,
    context: 'org',
    slug: values.slug,
  });

async function signInWithNeonAuth<T>(credentials: {
  email: string;
  password: string;
  context: 'platform' | 'member' | 'org';
  slug?: string;
}): Promise<T> {
  const { data } = await apiClient.post<ApiResponse<T>>(
    '/auth/neon/sign-in',
    credentials,
  );
  return data.data;
}

export const signUpWithNeonAuth = async (values: {
  name: string;
  email: string;
  password: string;
}): Promise<void> => {
  await apiClient.post<ApiResponse<unknown>>('/auth/neon/signup', values);
};

export const sendNeonAuthVerification = async (
  email: string,
): Promise<void> => {
  await apiClient.post<ApiResponse<unknown>>('/auth/neon/verification/send', {
    email,
  });
};

export const verifyNeonAuthEmail = async (
  email: string,
  otp: string,
): Promise<void> => {
  await apiClient.post<ApiResponse<unknown>>(
    '/auth/neon/verification/verify',
    { email, otp },
  );
};

export const requestNeonAuthPasswordReset = async (
  email: string,
): Promise<void> => {
  await apiClient.post<ApiResponse<unknown>>(
    '/auth/neon/password-reset/request',
    { email },
  );
};

export const resetNeonAuthPassword = async (
  email: string,
  otp: string,
  newPassword: string,
): Promise<void> => {
  await apiClient.post<ApiResponse<unknown>>('/auth/neon/password-reset', {
    email,
    otp,
    newPassword,
  });
};

export const getNeonAuthErrorMessage = (
  error: unknown,
  fallback: string,
): string => {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

export const signOut = (): void => {
  removeAuthToken();
};

export const setAuthToken = (token: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('token', token);
    localStorage.removeItem('org_meta');
    localStorage.removeItem('official_meta');
    localStorage.removeItem('platform_meta');
  }
};

export const getAuthToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('token');
  }
  return null;
};

export const removeAuthToken = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token');
    localStorage.removeItem('org_meta');
    localStorage.removeItem('official_meta');
    localStorage.removeItem('platform_meta');
    sessionStorage.removeItem('demo_otp_hint');
  }
};

export interface DecodedTokenMeta {
  sub?: string;
  email?: string;
  type?: 'org' | 'member' | 'platform';
  orgId?: string;
  slug?: string;
  role?: string;
  platformRole?: string;
  isDemo?: boolean;
  exp?: number;
}

export const decodeTokenMeta = (): DecodedTokenMeta | null => {
  const token = getAuthToken();
  if (!token || typeof window === 'undefined') return null;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${('00' + c.charCodeAt(0).toString(16)).slice(-2)}`)
        .join(''),
    );
    const payload = JSON.parse(json) as DecodedTokenMeta;
    if (
      payload.type === 'org' ||
      payload.type === 'platform' ||
      payload.type === 'member'
    ) {
      return payload;
    }

    const organisation = getOrgMeta();
    if (organisation) {
      const official = getOfficialMeta();
      return {
        ...payload,
        type: 'org',
        orgId: organisation.id,
        slug: organisation.slug,
        role: official?.role,
        isDemo: organisation.isDemo,
      };
    }

    const platform = getPlatformMeta();
    if (platform) {
      return {
        ...payload,
        type: 'platform',
        platformRole: platform.platformRole,
        isDemo: platform.isDemo,
      };
    }

    return { ...payload, type: 'member' };
  } catch {
    return null;
  }
};

export const setDemoOtpHint = (identifier: string, code: string): void => {
  if (typeof window !== 'undefined') {
    sessionStorage.setItem(
      'demo_otp_hint',
      JSON.stringify({ identifier, code }),
    );
  }
};

export const getDemoOtpHint = (
  identifier?: string,
): { identifier: string; code: string } | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem('demo_otp_hint');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { identifier: string; code: string };
    if (
      identifier &&
      parsed.identifier.toLowerCase() !== identifier.trim().toLowerCase()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const clearDemoOtpHint = (): void => {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem('demo_otp_hint');
  }
};

export interface OrgMeta {
  id: string;
  name: string;
  slug: string;
  isDemo?: boolean;
}

export interface OfficialMeta {
  id: string;
  name: string;
  phone: string;
  email?: string;
  memberId: string;
  role: string;
}

export interface PlatformMeta {
  id: string;
  name: string;
  email: string;
  platformRole: string;
  isDemo?: boolean;
}

export const setOrgMeta = (meta: OrgMeta): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('org_meta', JSON.stringify(meta));
  }
};

export const getOrgMeta = (): OrgMeta | null => {
  if (typeof window !== 'undefined') {
    const meta = localStorage.getItem('org_meta');
    return meta ? JSON.parse(meta) : null;
  }
  return null;
};

export const removeOrgMeta = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('org_meta');
  }
};

export const setOfficialMeta = (meta: OfficialMeta): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('official_meta', JSON.stringify(meta));
  }
};

export const getOfficialMeta = (): OfficialMeta | null => {
  if (typeof window !== 'undefined') {
    const meta = localStorage.getItem('official_meta');
    return meta ? JSON.parse(meta) : null;
  }
  return null;
};

export const removeOfficialMeta = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('official_meta');
  }
};

export const setPlatformMeta = (meta: PlatformMeta): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('platform_meta', JSON.stringify(meta));
  }
};

export const getPlatformMeta = (): PlatformMeta | null => {
  if (typeof window !== 'undefined') {
    const meta = localStorage.getItem('platform_meta');
    return meta ? JSON.parse(meta) : null;
  }
  return null;
};
