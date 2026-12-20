import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth, useBranch, usePermission, useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { hasPermission, OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { queryKeys } from '@/lib/query/queryKeys';
import {
  useBranchDetailsQuery,
  useCreateBranchMutation,
  useInfiniteBranchesQuery,
  useUpdateBranchMutation,
} from '../api/branch.queries';
import type {
  BranchItem,
  BranchListFilters,
  BranchStatusValue,
  BranchTypeValue,
  CreateBranchPayload,
  UpdateBranchPayload,
} from '../types';

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/**
 * 1. Mobile hook mirroring web `useBranchList` with infinite-scroll pagination & role permissions.
 */
export function useBranchList() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { can, canAccessRoute } = usePermission();
  const {
    isSuperAdmin,
    selectedOrganization,
    selectedBranch,
    setSelectedBranch,
    refetchBranches,
  } = useBranch();

  const isOwner = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER] });
  const canViewBranch = isSuperAdmin || can('branches.view');
  const canCreateBranch = isSuperAdmin || (isOwner && can('branches.create'));
  const canEditBranch = isSuperAdmin || can('branches.edit');
  const canDeleteBranch = isSuperAdmin || can('branches.delete');

  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? null
    : user?.organizationId ?? selectedOrganization?.id ?? null;

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [statusFilter, setStatusFilter] = useState<BranchStatusValue | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<BranchTypeValue | 'all'>('all');
  const [sortBy, setSortBy] = useState<NonNullable<BranchListFilters['sortBy']>>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [deleteModalBranch, setDeleteModalBranch] = useState<BranchItem | null>(null);
  const [copyModalBranch, setCopyModalBranch] = useState<BranchItem | null>(null);

  const queryFilters = useMemo<Omit<BranchListFilters, 'page'>>(
    () => ({
      organizationId: effectiveOrgId ?? undefined,
      search: debouncedSearch.trim() || undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      branchType: typeFilter !== 'all' ? typeFilter : undefined,
      limit: 10,
      sortBy,
      sortOrder,
    }),
    [effectiveOrgId, debouncedSearch, statusFilter, typeFilter, sortBy, sortOrder],
  );

  const shouldFetch = canViewBranch && (!isSuperAdmin || Boolean(effectiveOrgId));
  const listQuery = useInfiniteBranchesQuery(queryFilters, Boolean(shouldFetch));

  const handleRefresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.branches.all });
    listQuery.refresh();
    void refetchBranches();
  }, [listQuery, queryClient, refetchBranches]);

  const handleSortChange = useCallback((combined: string) => {
    const [field, order] = combined.split(':');
    if (field) {
      setSortBy(field as NonNullable<BranchListFilters['sortBy']>);
    }
    if (order === 'asc' || order === 'desc') {
      setSortOrder(order);
    }
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearch('');
    setStatusFilter('all');
    setTypeFilter('all');
    setSortBy('createdAt');
    setSortOrder('desc');
  }, []);

  const handleSetActiveBranch = useCallback(
    (branch: BranchItem) => {
      void setSelectedBranch(branch);
      showToast({
        variant: 'success',
        title: 'Branch Context Updated',
        message: `Active context switched to "${branch.name}".`,
      });
    },
    [setSelectedBranch, showToast],
  );

  return {
    branchesData: listQuery.items,
    totalCount: listQuery.total,
    loading: listQuery.isLoading,
    isRefetching: listQuery.isRefetching,
    isFetchingNextPage: listQuery.isFetchingNextPage,
    isFetchNextPageError: listQuery.isFetchNextPageError,
    hasNextPage: listQuery.hasNextPage,
    isError: listQuery.isError,
    error: listQuery.error,
    loadMore: listQuery.loadMore,
    retryNextPage: listQuery.retryNextPage,
    handleRefresh,

    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    typeFilter,
    setTypeFilter,
    sortBy,
    sortOrder,
    handleSortChange,
    handleResetFilters,

    isOwner,
    isSuperAdmin,
    effectiveOrgId,
    canViewBranch,
    canCreateBranch,
    canEditBranch,
    canDeleteBranch,
    canEditItem: (branchId: string) =>
      isSuperAdmin || hasPermission(user, 'branches.edit', branchId),
    canDeleteItem: (branchId: string) =>
      isSuperAdmin || hasPermission(user, 'branches.delete', branchId),
    currentBranch: selectedBranch,
    handleSetActiveBranch,

    deleteModalBranch,
    setDeleteModalBranch,
    copyModalBranch,
    setCopyModalBranch,

    navigateToCreate: () => router.push('/(staff)/branches/create' as never),
    navigateToDetails: (branchId: string) =>
      router.push(`/(staff)/branches/${branchId}` as never),
    navigateToEdit: (branchId: string) =>
      router.push(`/(staff)/branches/${branchId}/edit` as never),
  };
}

/**
 * 2. Mobile hook mirroring web `useBranchCreate`.
 */
export function useBranchCreate() {
  const router = useRouter();
  const { showToast } = useToast();
  const { can, canAccessRoute } = usePermission();
  const { isSuperAdmin, refetchBranches, setSelectedBranch } = useBranch();
  const [serverError, setServerError] = useState<string | null>(null);

  const isOwner = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER] });
  const canCreateBranch = isSuperAdmin || (isOwner && can('branches.create'));
  const createMutation = useCreateBranchMutation();

  const handleCreate = async (payload: CreateBranchPayload, isDraftExit: boolean) => {
    try {
      setServerError(null);
      const created = await createMutation.mutateAsync(payload);
      await refetchBranches();
      if (created?.id) {
        await setSelectedBranch(created);
      }
      showToast({
        variant: 'success',
        title: isDraftExit ? 'Draft Saved' : 'Branch Created',
        message: isDraftExit
          ? `Draft branch "${created.name}" created and saved.`
          : `Branch "${created.name}" (${created.code}) created successfully.`,
      });
      router.replace('/(staff)/branches' as never);
    } catch (err) {
      const normalized = normalizeApiError(err);
      setServerError(normalized.message);
      showToast({
        variant: 'error',
        title: 'Creation Failed',
        message: normalized.message,
      });
    }
  };

  return {
    canCreateBranch,
    isSubmitting: createMutation.isPending,
    serverError,
    handleCreate,
    handleCancel: () => router.back(),
  };
}

/**
 * 3. Mobile hook mirroring web `useBranchEdit`.
 */
export function useBranchEdit() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const branchId = typeof id === 'string' ? id : undefined;
  const { showToast } = useToast();
  const { user } = useAuth();
  const { isSuperAdmin, selectedOrganization, refetchBranches } = useBranch();
  const [serverError, setServerError] = useState<string | null>(null);

  const canEditBranch = isSuperAdmin || hasPermission(user, 'branches.edit', branchId ?? null);
  const detailsQuery = useBranchDetailsQuery(
    branchId,
    selectedOrganization?.id ?? null,
    Boolean(branchId && canEditBranch),
  );
  const updateMutation = useUpdateBranchMutation(branchId ?? '');

  const handleUpdate = async (payload: UpdateBranchPayload) => {
    if (!branchId) return;
    try {
      setServerError(null);
      const updated = await updateMutation.mutateAsync(payload);
      await refetchBranches();
      showToast({
        variant: 'success',
        title: 'Branch Updated',
        message: `Branch "${updated.name}" updated successfully.`,
      });
      router.replace(`/(staff)/branches/${branchId}` as never);
    } catch (err) {
      const normalized = normalizeApiError(err);
      setServerError(normalized.message);
      showToast({
        variant: 'error',
        title: 'Update Failed',
        message: normalized.message,
      });
    }
  };

  return {
    branchId,
    branch: detailsQuery.data ?? null,
    loading: detailsQuery.isLoading,
    isError: detailsQuery.isError,
    error: detailsQuery.error,
    isSubmitting: updateMutation.isPending,
    serverError,
    canEditBranch,
    refetch: detailsQuery.refetch,
    handleUpdate,
    handleCancel: () => router.back(),
    handleBackToBranches: () => router.replace('/(staff)/branches' as never),
  };
}

/**
 * 4. Mobile hook mirroring web `useBranchDetails`.
 */
export function useBranchDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const branchId = typeof id === 'string' ? id : undefined;
  const { showToast } = useToast();
  const { user } = useAuth();
  const { isSuperAdmin, selectedOrganization, selectedBranch, setSelectedBranch, refetchBranches } =
    useBranch();

  const canViewBranch = isSuperAdmin || hasPermission(user, 'branches.view', branchId ?? null);
  const canEditBranch = isSuperAdmin || hasPermission(user, 'branches.edit', branchId ?? null);
  const canDeleteBranch = isSuperAdmin || hasPermission(user, 'branches.delete', branchId ?? null);

  const detailsQuery = useBranchDetailsQuery(
    branchId,
    selectedOrganization?.id ?? null,
    Boolean(branchId && canViewBranch),
  );
  const updateMutation = useUpdateBranchMutation(branchId ?? '');

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);

  const branch = detailsQuery.data ?? null;
  const isCurrentActive = Boolean(branch?.id && selectedBranch?.id === branch.id);

  const handleStatusChange = async (newStatus: BranchStatusValue) => {
    if (!branch?.id) return;
    try {
      await updateMutation.mutateAsync({ status: newStatus });
      showToast({
        variant: 'success',
        title: 'Status Updated',
        message: `Branch status updated to ${newStatus.replace('_', ' ')}.`,
      });
      await detailsQuery.refetch();
      await refetchBranches();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Status Update Failed',
        message: normalizeApiError(err).message,
      });
    }
  };

  const handleSetActiveContext = () => {
    if (!branch) return;
    void setSelectedBranch(branch);
    showToast({
      variant: 'success',
      title: 'Branch Context Updated',
      message: `Active context switched to "${branch.name}".`,
    });
  };

  return {
    branchId,
    branch,
    loading: detailsQuery.isLoading,
    isError: detailsQuery.isError,
    error: detailsQuery.error,
    statusUpdating: updateMutation.isPending,
    isCurrentActive,
    canViewBranch,
    canEditBranch,
    canDeleteBranch,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    isCopyModalOpen,
    setIsCopyModalOpen,
    refetch: detailsQuery.refetch,
    handleStatusChange,
    handleSetActiveContext,
    handleBackToBranches: () => router.replace('/(staff)/branches' as never),
    handleNavigateToEdit: () => {
      if (branch?.id) {
        router.push(`/(staff)/branches/${branch.id}/edit` as never);
      }
    },
    handleDeleteSuccess: async () => {
      await refetchBranches();
      router.replace('/(staff)/branches' as never);
    },
    handleCopySuccess: async () => {
      await detailsQuery.refetch();
      await refetchBranches();
    },
  };
}
