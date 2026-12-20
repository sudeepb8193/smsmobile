import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { BranchSummary, OrganizationSummary, PaginatedResult } from '@/types';
import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { isSuperAdminUser } from '@/lib/permissions';
import { queryKeys } from '@/lib/query/queryKeys';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';

function unwrapList<T>(res: PaginatedResult<T> | T[] | undefined): T[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.items)) return res.items;
  if (Array.isArray(res.data)) return res.data;
  return [];
}

export function useBranch() {
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);
  const selectedOrganization = useBranchStore((s) => s.selectedOrganization);
  const selectedBranch = useBranchStore((s) => s.selectedBranch);
  const setAvailableOrganizations = useBranchStore((s) => s.setAvailableOrganizations);
  const setAvailableBranches = useBranchStore((s) => s.setAvailableBranches);
  const setSelectedOrganization = useBranchStore((s) => s.setSelectedOrganization);
  const setSelectedBranch = useBranchStore((s) => s.setSelectedBranch);

  const isAuthenticated = status === 'AUTHENTICATED' && Boolean(user);
  const isSuperAdmin = isSuperAdminUser(user);

  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? null
    : user?.organizationId ?? selectedOrganization?.id ?? null;

  const organisationsQuery = useQuery({
    queryKey: queryKeys.organisations.list({ limit: 25, sortBy: 'name', sortOrder: 'asc' }),
    queryFn: () =>
      apiClient.get<PaginatedResult<OrganizationSummary> | OrganizationSummary[]>(
        API_ENDPOINTS.ORGANISATIONS.SUPER_ADMIN_LIST,
        { params: { limit: 25, sortBy: 'name', sortOrder: 'asc' } },
      ),
    enabled: Boolean(isAuthenticated && isSuperAdmin),
    staleTime: 5 * 60 * 1000,
  });

  const organisations = useMemo(() => {
    if (isSuperAdmin) return unwrapList(organisationsQuery.data);
    if (user?.organization) return [user.organization];
    if (user?.organizationId) {
      return [{ id: user.organizationId, name: user.organizationName ?? 'Organization' }];
    }
    return [];
  }, [isSuperAdmin, organisationsQuery.data, user]);

  const branchesQuery = useQuery({
    queryKey: queryKeys.branches.list(effectiveOrgId, {
      limit: 25,
      sortBy: 'createdAt',
      sortOrder: 'asc',
    }),
    queryFn: () =>
      apiClient.get<PaginatedResult<BranchSummary> | BranchSummary[]>(
        API_ENDPOINTS.BRANCHES.LIST,
        {
          params: {
            organizationId: effectiveOrgId ?? undefined,
            limit: 25,
            sortBy: 'createdAt',
            sortOrder: 'asc',
          },
        },
      ),
    enabled: Boolean(isAuthenticated && effectiveOrgId),
    staleTime: 5 * 60 * 1000,
  });

  const branches = useMemo(() => unwrapList(branchesQuery.data), [branchesQuery.data]);

  useEffect(() => {
    if (isSuperAdmin && organisations.length > 0) {
      setAvailableOrganizations(organisations);
    }
  }, [isSuperAdmin, organisations, setAvailableOrganizations]);

  useEffect(() => {
    if (branchesQuery.isSuccess) {
      setAvailableBranches(branches);
    }
  }, [branches, branchesQuery.isSuccess, setAvailableBranches]);

  useEffect(() => {
    if (!isSuperAdmin || organisations.length === 0) return;
    const matched = organisations.find((o) => o.id === selectedOrganization?.id);
    if (matched) {
      if (matched.name !== selectedOrganization?.name) {
        void setSelectedOrganization(matched);
      }
      return;
    }
    const activeFirst = organisations.find((o) => o.status === 'active') ?? organisations[0];
    if (activeFirst) {
      void setSelectedOrganization(activeFirst);
    }
  }, [
    isSuperAdmin,
    organisations,
    selectedOrganization?.id,
    selectedOrganization?.name,
    setSelectedOrganization,
  ]);

  useEffect(() => {
    if (branches.length === 0) return;
    const matched = branches.find((b) => b.id === selectedBranch?.id);
    if (matched) {
      if (matched.name !== selectedBranch?.name || matched.status !== selectedBranch?.status) {
        void setSelectedBranch(matched, effectiveOrgId);
      }
      return;
    }
    const activeFirst = branches.find((b) => b.status === 'active') ?? branches[0];
    if (activeFirst) {
      void setSelectedBranch(activeFirst, effectiveOrgId);
    }
  }, [
    branches,
    effectiveOrgId,
    selectedBranch?.id,
    selectedBranch?.name,
    selectedBranch?.status,
    setSelectedBranch,
  ]);

  return {
    isSuperAdmin,
    effectiveOrgId,
    organisations,
    selectedOrganization,
    setSelectedOrganization,
    organisationsLoading: organisationsQuery.isLoading,
    branches,
    selectedBranch,
    setSelectedBranch: (branch: BranchSummary | null) => setSelectedBranch(branch, effectiveOrgId),
    branchesLoading: branchesQuery.isLoading,
    refetchBranches: branchesQuery.refetch,
  };
}
