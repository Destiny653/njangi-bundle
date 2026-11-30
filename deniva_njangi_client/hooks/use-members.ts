import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  findAllMembers,
  findMemberById,
  createMember,
  updateMember,
  updateMemberPermissions,
  updateMemberStatus,
  removeMember,
  searchMembers,
} from '@/services/member.service';
import {
  CreateMemberFormValues,
  UpdateMemberFormValues,
  UpdateMemberPermissionsValues,
  UpdateMemberStatusValues,
} from '@/lib/schemas/index.schema';
import { toast } from 'sonner';
import { AxiosError } from 'axios';

export const useAllMembers = (
  page = 1,
  limit = 10,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: ['members', page, limit],
    queryFn: () => findAllMembers(page, limit),
    ...options,
  });

export const useMemberById = (id: string) =>
  useQuery({
    queryKey: ['members', id],
    queryFn: () => findMemberById(id),
    enabled: !!id,
  });

export const useCreateMember = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: CreateMemberFormValues) => createMember(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      toast.success('Member created successfully');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(error?.response?.data?.message || 'Failed to create member');
    },
  });
};

export const useUpdateMember = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: string;
      values: UpdateMemberFormValues;
    }) => updateMember(id, values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['members', data.id] });
      toast.success('Member updated successfully');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(error?.response?.data?.message || 'Failed to update member');
    },
  });
};

export const useUpdateMemberPermissions = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: string;
      values: UpdateMemberPermissionsValues;
    }) => updateMemberPermissions(id, values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['members', data.id] });
      toast.success('Permissions updated successfully');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(
        error?.response?.data?.message || 'Failed to update permissions',
      );
    },
  });
};

export const useUpdateMemberStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: string;
      values: UpdateMemberStatusValues;
    }) => updateMemberStatus(id, values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['members', data.id] });
      toast.success('Status updated successfully');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(error?.response?.data?.message || 'Failed to update status');
    },
  });
};

export const useRemoveMember = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => removeMember(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      toast.success('Member removed successfully');
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toast.error(error?.response?.data?.message || 'Failed to remove member');
    },
  });
};

export const useSearchMembers = (query: string) =>
  useQuery({
    queryKey: ['members', 'search', query],
    queryFn: () => searchMembers(query),
    enabled: !!query && query.length > 0,
  });

export const useMembers = () => {
  return {
    useAllMembers,
    useMemberById,
    useSearchMembers,
    useCreateMember,
    useUpdateMember,
    useUpdateMemberPermissions,
    useUpdateMemberStatus,
    useRemoveMember,
  };
};
