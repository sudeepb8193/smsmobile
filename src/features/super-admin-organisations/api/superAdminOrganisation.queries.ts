import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { useInfinitePagination } from '@/hooks/useInfinitePagination';
import type {
  CreateOrganisationRequestPayload,
  SuperAdminOrganisationItem,
  SuperAdminOrganisationListFilters,
  SuperAdminOrganisationListResponse,
  UpdateOrganisationRequestPayload,
} from '../types';
import { superAdminOrganisationApi } from './superAdminOrganisation.api';

export function useSuperAdminOrganisationsQuery(
  filters: SuperAdminOrganisationListFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.organisations.list({ ...filters }),
    queryFn: () => superAdminOrganisationApi.list(filters),
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useInfiniteSuperAdminOrganisationsQuery(
  filters: Omit<SuperAdminOrganisationListFilters, 'page'>,
  enabled = true,
) {
  return useInfinitePagination<SuperAdminOrganisationItem, SuperAdminOrganisationListResponse>({
    queryKey: queryKeys.organisations.infiniteList({ ...filters }),
    queryFn: (pageParam) => superAdminOrganisationApi.list({ ...filters, page: pageParam }),
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useSuperAdminOrganisationDetailsQuery(
  organisationId: string | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.organisations.detail(organisationId ?? ''),
    queryFn: () => superAdminOrganisationApi.getById(organisationId ?? ''),
    enabled: Boolean(enabled && organisationId),
    staleTime: 30 * 1000,
  });
}

export function useMarketplaceSettingQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.organisations.marketplace(),
    queryFn: () => superAdminOrganisationApi.getMarketplaceSetting(),
    enabled,
    staleTime: 60 * 1000,
  });
}

export function useCreateOrganisationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateOrganisationRequestPayload) =>
      superAdminOrganisationApi.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.organisations.all });
    },
  });
}

export function useUpdateOrganisationMutation(organisationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateOrganisationRequestPayload) =>
      superAdminOrganisationApi.update(organisationId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.organisations.all });
    },
  });
}

export function useUpdateOrganisationStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      organisationId,
      status,
    }: {
      organisationId: string;
      status: 'active' | 'inactive' | 'suspended';
    }) => superAdminOrganisationApi.updateStatus(organisationId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.organisations.all });
    },
  });
}

export function useDeleteOrganisationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (organisationId: string) =>
      superAdminOrganisationApi.remove(organisationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.organisations.all });
    },
  });
}

export function useToggleMarketplaceMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ enabled, reason }: { enabled: boolean; reason?: string }) =>
      superAdminOrganisationApi.updateMarketplaceSetting(enabled, reason),
    onSuccess: (res) => {
      queryClient.setQueryData(queryKeys.organisations.marketplace(), res);
      void queryClient.invalidateQueries({ queryKey: queryKeys.organisations.marketplace() });
    },
  });
}
