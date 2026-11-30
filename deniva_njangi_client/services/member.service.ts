import apiClient from '@/lib/axios';
import {
  Member,
  CreateMemberFormValues,
  UpdateMemberFormValues,
  UpdateMemberPermissionsValues,
  UpdateMemberStatusValues,
} from '@/lib/schemas/index.schema';
import { PaginatedData, PaginatedResponse, ApiResponse } from '@/types/api';

export const createMember = async (
  values: CreateMemberFormValues,
): Promise<Member> => {
  try {
    const { data } = await apiClient.post<ApiResponse<Member>>(
      '/members',
      values,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const findAllMembers = async (
  page = 1,
  limit = 10,
): Promise<PaginatedData<Member>> => {
  try {
    const { data } = await apiClient.get<PaginatedResponse<Member>>(
      '/members',
      {
        params: { page, limit },
      },
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const findMemberById = async (id: string): Promise<Member> => {
  try {
    const { data } = await apiClient.get<ApiResponse<Member>>(`/members/${id}`);
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const updateMember = async (
  id: string,
  values: UpdateMemberFormValues,
): Promise<Member> => {
  try {
    const { data } = await apiClient.patch<ApiResponse<Member>>(
      `/members/${id}`,
      values,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const updateMemberPermissions = async (
  id: string,
  values: UpdateMemberPermissionsValues,
): Promise<Member> => {
  try {
    const { data } = await apiClient.patch<ApiResponse<Member>>(
      `/members/${id}/permissions`,
      values,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Specifically update member status
 */
export const updateMemberStatus = async (
  id: string,
  values: UpdateMemberStatusValues,
): Promise<Member> => {
  try {
    const { data } = await apiClient.patch<ApiResponse<Member>>(
      `/members/${id}/status`,
      values,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Remove a member from the organization
 */
/**
 * Search members by query
 */
export const searchMembers = async (query: string): Promise<Member[]> => {
  try {
    const { data } = await apiClient.get<ApiResponse<Member[]>>(
      '/members/search',
      {
        params: { q: query },
      },
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Remove a member from the organization
 */
export const removeMember = async (id: string): Promise<void> => {
  try {
    await apiClient.delete(`/members/${id}`);
  } catch (error) {
    throw error;
  }
};
