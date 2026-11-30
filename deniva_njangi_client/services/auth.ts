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
} from '@/lib/schemas/index.schema';
import { ApiResponse } from '@/types/api';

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
}): Promise<void> => {
  try {
    await apiClient.post('/auth/request-password-otp', values);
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

/**
 * Save access token to localStorage
 */
export const setAuthToken = (token: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('token', token);
  }
};

/**
 * Get access token from localStorage
 */
export const getAuthToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('token');
  }
  return null;
};

/**
 * Remove access token from localStorage
 */
export const removeAuthToken = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token');
  }
};

export interface OrgMeta {
  id: string;
  name: string;
  slug: string;
}

export interface OfficialMeta {
  id: string;
  name: string;
  phone: string;
  memberId: string;
  role: string;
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
