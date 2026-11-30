import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  findAllOrg,
  findOrgBySlug,
  getCurrentOrg,
  createOrg,
  authenticateOrg,
  updateOrg,
  PaginationParams,
} from '@/services/organisation.service';
import {
  CreateOrgFormValues,
  OrgAuthFormValues,
  UpdateOrgFormValues,
} from '@/lib/schemas/index.schema';
import { toast } from 'sonner';
import { AxiosError } from 'axios';

export const useOrganisations = () => {
  const queryClient = useQueryClient();

  // Queries
  const useAllOrganisations = (params: PaginationParams) =>
    useQuery({
      queryKey: ['organisations', params],
      queryFn: () => findAllOrg(params),
    });

  const useOrgBySlug = (slug: string) =>
    useQuery({
      queryKey: ['organisations', 'slug', slug],
      queryFn: () => findOrgBySlug(slug),
      enabled: !!slug,
    });

  const useOrgMe = () =>
    useQuery({
      queryKey: ['organisations', 'me'],
      queryFn: () => getCurrentOrg(),
    });

  // Mutations
  const useCreateOrg = () =>
    useMutation({
      mutationFn: (values: CreateOrgFormValues) => createOrg(values),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['organisations'] });
        toast.success('Organisation created successfully');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(
          error?.response?.data?.message || 'Failed to create organisation',
        );
      },
    });

  const useAuthenticateOrg = () =>
    useMutation({
      mutationFn: (values: OrgAuthFormValues) => authenticateOrg(values),
      onSuccess: () => {
        toast.success('Authenticated successfully');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(error?.response?.data?.message || 'Authentication failed');
      },
    });

  const useUpdateOrg = () =>
    useMutation({
      mutationFn: (values: UpdateOrgFormValues) => updateOrg(values),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['organisation'] });
        toast.success('Settings updated successfully');
      },
      onError: (error: AxiosError<{ message: string }>) => {
        toast.error(
          error?.response?.data?.message || 'Failed to update settings',
        );
      },
    });

  return {
    useAllOrganisations,
    useOrgBySlug,
    useOrgMe,
    useCreateOrg,
    useAuthenticateOrg,
    useUpdateOrg,
  };
};
