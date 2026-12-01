import apiClient from '@/lib/axios';
import {
  LoginFormValues,
  MemberVerificationFormValues,
  OrgLoginFormValues,
  OrgVerificationFormValues,
  OrgLoginResponse,
  OrgVerifyResponse,
  MemberLoginResponse,
  MemberVerifyResponse,
  PlatformLoginResponse,
} from '@/lib/schemas/index.schema';
import { ApiResponse } from '@/types/api';

export interface DemoAccountInfo {
  role: string;
  loginPage: string;
  organization?: string;
  slug?: string;
  email: string;
  password: string;
  access: string;
}

export interface DemoConfigResponse {
  demoMode: boolean;
  accounts: DemoAccountInfo[];
}

export const getDemoConfig = async (): Promise<DemoConfigResponse> => {
  const { data } = await apiClient.get<ApiResponse<DemoConfigResponse>>(
    '/auth/demo-config',
  );
  return data.data;
};

export const platformLogin = async (values: {
  email: string;
  password: string;
}): Promise<PlatformLoginResponse> => {
  const { data } = await apiClient.post<ApiResponse<PlatformLoginResponse>>(
    '/auth/platform/login',
    values,
  );
  return data.data;
};

export const memberLogin = async (
  values: LoginFormValues,
): Promise<MemberLoginResponse> => {
  try {
    const { data } = await apiClient.post<ApiResponse<MemberLoginResponse>>(
      '/auth/member/login',
      values,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const memberVerify = async (
  values: MemberVerificationFormValues,
): Promise<MemberVerifyResponse> => {
  try {
    const { data } = await apiClient.post<ApiResponse<MemberVerifyResponse>>(
      '/auth/member/verify',
      values,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Login to organization - sends OTP
 */
export const orgLogin = async (
  values: OrgLoginFormValues,
): Promise<OrgLoginResponse> => {
  try {
    const { data } = await apiClient.post<ApiResponse<OrgLoginResponse>>(
      '/auth/org/login',
      values,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Verify OTP and get access token
 */
export const orgVerification = async (
  values: OrgVerificationFormValues,
): Promise<OrgVerifyResponse> => {
  try {
    const { data } = await apiClient.post<ApiResponse<OrgVerifyResponse>>(
      '/auth/org/verify',
      values,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Request OTP for password reset/set
 */
export const requestPasswordOtp = async (values: {
  identifier: string;
}): Promise<{ message?: string; demoMode?: boolean; demoOtp?: string }> => {
  try {
    const { data } = await apiClient.post<
      ApiResponse<{ message?: string; demoMode?: boolean; demoOtp?: string }>
    >('/auth/request-password-otp', values);
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Set new password using OTP
 */
export const setPassword = async (values: {
  identifier: string;
  code: string;
  password: string;
}): Promise<void> => {
  try {
    await apiClient.post('/auth/set-password', values);
  } catch (error) {
    throw error;
  }
};

export const setAuthToken = (token: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('token', token);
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
    return JSON.parse(json) as DecodedTokenMeta;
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
