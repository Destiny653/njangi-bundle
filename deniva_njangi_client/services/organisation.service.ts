import apiClient from '@/lib/axios';
import {
  Organisation,
  CreateOrgFormValues,
  OrgAuthFormValues,
  CreateOrgResponse,
  UpdateOrgFormValues,
} from '@/lib/schemas/index.schema';
import { PaginatedData, ApiResponse } from '@/types/api';

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export const createOrg = async (
  values: CreateOrgFormValues,
): Promise<CreateOrgResponse> => {
  try {
    const { data } = await apiClient.post<ApiResponse<CreateOrgResponse>>(
      '/organisations',
      values,
    );
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const updateOrg = async (
  values: UpdateOrgFormValues,
): Promise<Organisation> => {
  try {
    const { data } = await apiClient.patch('/organisations/me', values);
    return data.data || data;
  } catch (error) {
    throw error;
  }
};

export const authenticateOrg = async (
  values: OrgAuthFormValues,
): Promise<{ organisation: Organisation; token: string }> => {
  try {
    const { data } = await apiClient.post<
      ApiResponse<{ organisation: Organisation; token: string }>
    >('/organisations/authenticate', values);
    return data.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get current authenticated organisation (uses token from header)
 */
export const getCurrentOrg = async (): Promise<Organisation> => {
  try {
    const token = localStorage.getItem('token');
    const { data } =
      await apiClient.get<ApiResponse<Organisation>>('/organisations/me', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const findAllOrg = async (
  params: PaginationParams,
): Promise<PaginatedData<Organisation>> => {
  try {
    const { data } = await apiClient.get<
      ApiResponse<PaginatedData<Organisation>>
    >(`/organisations`, {
      params: {
        page: params.page?.toString(),
        limit: params.limit?.toString(),
      },
    });
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const findOrgBySlug = async (slug: string): Promise<Organisation> => {
  try {
    const { data } = await apiClient.get<
      ApiResponse<PaginatedData<Organisation>>
    >(`/organisations?slug=${slug}`);
    // When searching by slug, we expect the first result in the data array
    if (data.success && data.data.data.length > 0) {
      return data.data.data[0];
    }
    throw new Error('Organisation not found');
  } catch (error) {
    throw error;
  }
};
