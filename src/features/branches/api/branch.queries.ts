import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { useInfinitePagination } from '@/hooks/useInfinitePagination';
import type {
  BranchItem,
  BranchListFilters,
  BranchListResponse,
  CopyBranchSettingsPayload,
  CreateBranchPayload,
  UpdateBranchPayload,
} from '../types';
import { branchApi } from './branch.api';

export function useInfiniteBranchesQuery(
  filters: Omit<BranchListFilters, 'page'>,
  enabled = true,
) {
  return useInfinitePagination<BranchItem, BranchListResponse>({
    queryKey: queryKeys.branches.infiniteList(filters.organizationId ?? null, { ...filters }),
    queryFn: (pageParam) => branchApi.list({ ...filters, page: pageParam }),
    enabled,
    staleTime: 60 * 1000,
  });
}

export function useBranchDetailsQuery(
  branchId: string | undefined,
  orgId: string | null = null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.branches.detail(orgId, branchId ?? ''),
    queryFn: () => branchApi.getById(branchId ?? ''),
    enabled: Boolean(enabled && branchId),
    staleTime: 30 * 1000,
  });
}

export function useBranchBlockersQuery(branchId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.branches.blockers(branchId ?? ''),
    queryFn: () => branchApi.getBlockers(branchId ?? ''),
    enabled: Boolean(enabled && branchId),
    staleTime: 0,
  });
}

export function useCreateBranchMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateBranchPayload) => branchApi.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.branches.all });
    },
  });
}

export function useUpdateBranchMutation(branchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateBranchPayload) => branchApi.update(branchId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.branches.all });
    },
  });
}

export function useDeleteBranchMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (branchId: string) => branchApi.remove(branchId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.branches.all });
    },
  });
}

export function useCopyBranchSettingsMutation(targetBranchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CopyBranchSettingsPayload) =>
      branchApi.copySettings(targetBranchId, payload),
    onSuccess: (_, variables) => {
      if (!variables.previewOnly) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.branches.all });
      }
    },
  });
}
