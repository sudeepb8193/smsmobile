import { useCallback, useEffect, useMemo, useState } from 'react';
import { Share } from 'react-native';
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { isSmsApiError } from '@/lib/api/errors';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { queryKeys } from '@/lib/query/queryKeys';
import { useAuth, useBranch, usePermission } from '@/hooks';
import { useUiStore } from '@/store/uiStore';
import { branchApi } from '@/features/branches';
import { userApi } from '../api/user.api';
import { invalidateUserQueries, syncCurrentUserSession } from '../api/user.queries';
import type {
  AssignUserRolePayload,
  BulkAssignRolePayload,
  ChangeUserStatusPayload,
  InviteUserPayload,
  UpdateUserPayload,
  UserRoleRef,
  UserStatusValue,
  UserSummary,
} from '../types';

function extractErrorMessage(error: unknown, fallback: string): string {
  if (isSmsApiError(error)) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}

export function extractDeleteBlockers(error: unknown): Record<string, unknown> | null {
  if (isSmsApiError(error)) {
    const deps = error.dependencies;
    if (deps && typeof deps === 'object') {
      return deps as Record<string, unknown>;
    }
    if (error.code === 'HISTORICAL_RECORDS_EXIST') {
      return { historicalRecords: 'Active business or audit records linked' };
    }
  }
  return null;
}

export function buildInviteSetupUrl(token?: string | null): string {
  if (!token) return '';
  return `salonflow://accept-invite?token=${encodeURIComponent(token)}`;
}

// ============================================================================
// 1. User Directory & Access Control Hook (`useUserManagement`)
// ============================================================================

export function useUserManagement() {
  const { user, activeOrganization } = useAuth();
  const { can, canAccessRoute } = usePermission();
  const { branches: tenantBranches, selectedOrganization } = useBranch();
  const showToast = useUiStore((s) => s.showToast);

  const isSuperAdmin = canAccessRoute({
    allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
  });
  const isOwner = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER] });
  const isBranchManager =
    !isSuperAdmin &&
    !isOwner &&
    canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER] });

  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? null
    : user?.organizationId ?? activeOrganization?.id ?? null;
  const effectiveOrgName = isSuperAdmin
    ? selectedOrganization?.name ?? ''
    : user?.organizationName ?? activeOrganization?.name ?? '';

  const canCreateUser = isSuperAdmin || can('users.create');
  const canEditUser = isSuperAdmin || can('users.edit');
  const canDeleteUser = isSuperAdmin || can('users.delete');
  // Backend UserRoleController restricts role assignment/removal/bulk-assign to SUPER_ADMIN & OWNER
  const canManageRoles = isSuperAdmin || isOwner;

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | UserStatusValue>('all');
  const [roleFilter, setRoleFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const filters = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      status: statusFilter,
      roleId: roleFilter || undefined,
      branchId: branchFilter || undefined,
      organizationId: effectiveOrgId || undefined,
      limit: 15,
    }),
    [branchFilter, debouncedSearch, effectiveOrgId, roleFilter, statusFilter],
  );

  const usersInfiniteQuery = useInfiniteQuery({
    queryKey: queryKeys.users.list(effectiveOrgId, filters),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      userApi.getUsers({
        ...filters,
        page: pageParam,
      }),
    getNextPageParam: (lastPage, allPages) => {
      const totalPages =
        lastPage.pagination?.totalPages ??
        lastPage.meta?.totalPages ??
        lastPage.totalPages ??
        1;
      const nextPage = allPages.length + 1;
      return nextPage <= totalPages ? nextPage : undefined;
    },
  });

  const users: UserSummary[] = useMemo(() => {
    const pages = usersInfiniteQuery.data?.pages ?? [];
    const seen = new Set<string>();
    const combined: UserSummary[] = [];
    for (const page of pages) {
      for (const u of page.items) {
        if (!seen.has(u.id)) {
          seen.add(u.id);
          combined.push(u);
        }
      }
    }
    return combined;
  }, [usersInfiniteQuery.data?.pages]);

  const firstPage = usersInfiniteQuery.data?.pages?.[0];
  const totalCount =
    firstPage?.pagination?.totalRecords ??
    firstPage?.meta?.totalRecords ??
    firstPage?.meta?.total ??
    firstPage?.total ??
    users.length;

  const availableRolesQuery = useQuery({
    queryKey: queryKeys.users.availableRoles(effectiveOrgId),
    queryFn: () => userApi.getAvailableRoles(effectiveOrgId),
  });

  const branchesQuery = useQuery({
    queryKey: queryKeys.branches.list(effectiveOrgId, { limit: 50, page: 1 }),
    queryFn: () =>
      branchApi.list({
        organizationId: effectiveOrgId ?? undefined,
        limit: 50,
        page: 1,
        sortBy: 'createdAt',
        sortOrder: 'asc',
      }),
    enabled: Boolean(effectiveOrgId) || tenantBranches.length === 0,
  });

  const availableRoles = useMemo(
    () => availableRolesQuery.data ?? [],
    [availableRolesQuery.data],
  );

  const availableBranches = useMemo(() => {
    const list = branchesQuery.data?.data ?? [];
    if (list.length > 0) {
      return list.map((b) => ({ id: b.id, name: b.name, code: b.code }));
    }
    return tenantBranches.map((b) => ({ id: b.id, name: b.name, code: b.code }));
  }, [branchesQuery.data?.data, tenantBranches]);

  const activeCount = useMemo(
    () => users.filter((u) => u.status === 'active').length,
    [users],
  );
  const pendingCount = useMemo(
    () => users.filter((u) => u.status === 'pending_invite').length,
    [users],
  );
  const expiredCount = useMemo(
    () =>
      users.filter((u) => u.status === 'pending_invite' && Boolean(u.isInviteExpired))
        .length,
    [users],
  );

  const statusFilterOptions = useMemo(
    () => [
      { value: 'all', label: 'All Statuses' },
      { value: 'active', label: 'Active Only' },
      { value: 'pending_invite', label: 'Pending Invite' },
      { value: 'suspended', label: 'Suspended' },
      { value: 'deactivated', label: 'Deactivated' },
    ],
    [],
  );

  const roleFilterOptions = useMemo(
    () => [
      { value: '', label: 'All Roles' },
      ...availableRoles.map((role) => ({
        value: role.id,
        label: role.name,
      })),
    ],
    [availableRoles],
  );

  const branchFilterOptions = useMemo(
    () => [
      { value: '', label: 'All Branches' },
      ...availableBranches.map((b) => ({
        value: b.id,
        label: b.name,
      })),
    ],
    [availableBranches],
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setRoleFilter('');
    setBranchFilter('');
  }, []);

  const inviteMutation = useMutation({
    mutationFn: (payload: InviteUserPayload) =>
      userApi.inviteUser({
        ...payload,
        organizationId: payload.organizationId ?? (effectiveOrgId || undefined),
      }),
    onSuccess: async () => {
      await invalidateUserQueries(effectiveOrgId);
    },
  });

  const resendInviteMutation = useMutation({
    mutationFn: (userId: string) => userApi.resendInvite(userId),
    onSuccess: async (res) => {
      await invalidateUserQueries(effectiveOrgId, res.id);
      showToast({
        variant: 'success',
        message: `Invitation renewed for ${res.displayName}!`,
      });
      if (res.inviteToken) {
        const setupUrl = buildInviteSetupUrl(res.inviteToken);
        await Share.share({
          message: `Accept your SalonFlow Pro invitation: ${setupUrl}`,
        }).catch(() => undefined);
      }
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to resend invitation.'),
      });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: UpdateUserPayload }) =>
      userApi.updateUser(userId, payload),
    onSuccess: async (updated, vars) => {
      await invalidateUserQueries(effectiveOrgId, vars.userId);
      showToast({
        variant: 'success',
        message: `User "${updated.displayName}" updated successfully.`,
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to update user profile.'),
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: (userId: string) => userApi.deleteUser(userId),
    onSuccess: async () => {
      await invalidateUserQueries(effectiveOrgId);
      showToast({
        variant: 'success',
        message: 'User deleted successfully.',
      });
    },
  });

  const assignRoleMutation = useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: AssignUserRolePayload }) =>
      userApi.assignRole(userId, payload),
    onSuccess: async (_, vars) => {
      await invalidateUserQueries(effectiveOrgId, vars.userId);
      await syncCurrentUserSession();
      showToast({
        variant: 'success',
        message: 'Role assigned successfully.',
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to assign role.'),
      });
    },
  });

  const changeStatusMutation = useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string;
      payload: ChangeUserStatusPayload;
    }) => userApi.changeUserStatus(userId, payload),
    onSuccess: async (res, vars) => {
      await invalidateUserQueries(effectiveOrgId, vars.userId);
      showToast({
        variant: 'success',
        message:
          res?.message || `User status updated to ${vars.payload.status.replace('_', ' ')}.`,
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to update user status.'),
      });
    },
  });

  const bulkAssignMutation = useMutation({
    mutationFn: (payload: BulkAssignRolePayload) => userApi.bulkAssignRoles(payload),
    onSuccess: async () => {
      await invalidateUserQueries(effectiveOrgId);
      await syncCurrentUserSession();
    },
  });

  return {
    currentUser: user,
    canCreateUser,
    canEditUser,
    canDeleteUser,
    canManageRoles,
    isSuperAdmin,
    isOwner,
    isBranchManager,
    effectiveOrgId,
    effectiveOrgName,

    users,
    totalCount,
    activeCount,
    pendingCount,
    expiredCount,
    availableRoles,
    availableBranches,

    loading: usersInfiniteQuery.isLoading,
    isRefetching: usersInfiniteQuery.isRefetching,
    isFetchingNextPage: usersInfiniteQuery.isFetchingNextPage,
    isFetchNextPageError: usersInfiniteQuery.isFetchNextPageError,
    hasNextPage: Boolean(usersInfiniteQuery.hasNextPage),
    isError: usersInfiniteQuery.isError,
    error: usersInfiniteQuery.error
      ? extractErrorMessage(usersInfiniteQuery.error, 'Unable to load users.')
      : null,
    loadMore: () => {
      if (usersInfiniteQuery.hasNextPage && !usersInfiniteQuery.isFetchingNextPage) {
        void usersInfiniteQuery.fetchNextPage();
      }
    },
    retryNextPage: () => {
      void usersInfiniteQuery.fetchNextPage();
    },
    refetchUsers: usersInfiniteQuery.refetch,

    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    roleFilter,
    setRoleFilter,
    branchFilter,
    setBranchFilter,
    statusFilterOptions,
    roleFilterOptions,
    branchFilterOptions,
    handleResetFilters,

    inviteUser: inviteMutation.mutateAsync,
    isInviting: inviteMutation.isPending,
    resendInvite: resendInviteMutation.mutateAsync,
    resendingUserId: resendInviteMutation.isPending
      ? resendInviteMutation.variables ?? null
      : null,
    updateUser: updateUserMutation.mutateAsync,
    isUpdatingUser: updateUserMutation.isPending,
    deleteUser: deleteUserMutation.mutateAsync,
    isDeletingUser: deleteUserMutation.isPending,
    assignRole: assignRoleMutation.mutateAsync,
    isAssigningRole: assignRoleMutation.isPending,
    changeUserStatus: changeStatusMutation.mutateAsync,
    isChangingStatus: changeStatusMutation.isPending,
    bulkAssignRoles: bulkAssignMutation.mutateAsync,
    isBulkAssigning: bulkAssignMutation.isPending,
  };
}

// ============================================================================
// 2. Single User Details Hook (`useUserDetails`)
// ============================================================================

export function useUserDetails(userId: string | undefined) {
  const { user: currentUser, activeOrganization } = useAuth();
  const { can, canAccessRoute } = usePermission();
  const { selectedOrganization } = useBranch();
  const showToast = useUiStore((s) => s.showToast);

  const isSuperAdmin = canAccessRoute({
    allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
  });
  const isOwner = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER] });
  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? null
    : currentUser?.organizationId ?? activeOrganization?.id ?? null;

  const canEditUser = isSuperAdmin || can('users.edit');
  const canDeleteUser = isSuperAdmin || can('users.delete');
  const canCreateUser = isSuperAdmin || can('users.create');
  const canManageRoles = isSuperAdmin || isOwner;

  const userQuery = useQuery({
    queryKey: queryKeys.users.detail(effectiveOrgId, userId),
    queryFn: () => userApi.getUserById(userId!),
    enabled: Boolean(userId),
  });

  const roleDetailsQuery = useQuery({
    queryKey: queryKeys.users.rolesDetail(effectiveOrgId, userId),
    queryFn: () => userApi.getUserRoleDetails(userId!),
    enabled: Boolean(userId),
  });

  const availableRolesQuery = useQuery({
    queryKey: queryKeys.users.availableRoles(effectiveOrgId),
    queryFn: () => userApi.getAvailableRoles(effectiveOrgId),
    enabled: canManageRoles,
  });

  const updateUserMutation = useMutation({
    mutationFn: (payload: UpdateUserPayload) => userApi.updateUser(userId!, payload),
    onSuccess: async () => {
      await invalidateUserQueries(effectiveOrgId, userId);
      showToast({ variant: 'success', message: 'User profile updated successfully.' });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to update user profile.'),
      });
    },
  });

  const assignRoleMutation = useMutation({
    mutationFn: (payload: AssignUserRolePayload) => userApi.assignRole(userId!, payload),
    onSuccess: async () => {
      await invalidateUserQueries(effectiveOrgId, userId);
      await syncCurrentUserSession();
      showToast({ variant: 'success', message: 'Role assigned successfully.' });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to assign role.'),
      });
    },
  });

  const setPrimaryRoleMutation = useMutation({
    mutationFn: (role: UserRoleRef) =>
      userApi.setPrimaryRole(userId!, role.roleId || role.id),
    onSuccess: async (_, role) => {
      await invalidateUserQueries(effectiveOrgId, userId);
      showToast({
        variant: 'success',
        message: `Set "${role.name}" as Primary Role.`,
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to set primary role.'),
      });
    },
  });

  const removeRoleMutation = useMutation({
    mutationFn: (roleId: string) => userApi.removeRole(userId!, roleId),
    onSuccess: async () => {
      await invalidateUserQueries(effectiveOrgId, userId);
      await syncCurrentUserSession();
      showToast({ variant: 'success', message: 'Role removed from user.' });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to remove role.'),
      });
    },
  });

  const changeStatusMutation = useMutation({
    mutationFn: (payload: ChangeUserStatusPayload) =>
      userApi.changeUserStatus(userId!, payload),
    onSuccess: async (_, vars) => {
      await invalidateUserQueries(effectiveOrgId, userId);
      showToast({
        variant: 'success',
        message: `User status changed to ${vars.status.replace('_', ' ')}.`,
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to update user status.'),
      });
    },
  });

  const resendInviteMutation = useMutation({
    mutationFn: () => userApi.resendInvite(userId!),
    onSuccess: async (res) => {
      await invalidateUserQueries(effectiveOrgId, userId);
      showToast({ variant: 'success', message: 'Invitation renewed.' });
      if (res.inviteToken) {
        await Share.share({
          message: `Accept your SalonFlow Pro invitation: ${buildInviteSetupUrl(res.inviteToken)}`,
        }).catch(() => undefined);
      }
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to resend invitation.'),
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: () => userApi.deleteUser(userId!),
    onSuccess: async () => {
      await invalidateUserQueries(effectiveOrgId, userId);
      showToast({ variant: 'success', message: 'User deleted successfully.' });
    },
  });

  return {
    currentUser,
    user: userQuery.data ?? null,
    userDetails: roleDetailsQuery.data ?? null,
    availableRoles: availableRolesQuery.data ?? [],
    isLoading: userQuery.isLoading,
    detailsLoading: roleDetailsQuery.isLoading,
    error: userQuery.error
      ? extractErrorMessage(userQuery.error, 'Unable to load user details.')
      : null,
    canEditUser,
    canDeleteUser,
    canCreateUser,
    canManageRoles,
    refetch: async () => {
      await Promise.all([userQuery.refetch(), roleDetailsQuery.refetch()]);
    },
    updateUser: updateUserMutation.mutateAsync,
    isUpdatingUser: updateUserMutation.isPending,
    assignRole: assignRoleMutation.mutateAsync,
    isAssigningRole: assignRoleMutation.isPending,
    setPrimaryRole: setPrimaryRoleMutation.mutateAsync,
    removeRole: removeRoleMutation.mutateAsync,
    isRemovingRole: removeRoleMutation.isPending,
    changeStatus: changeStatusMutation.mutateAsync,
    isChangingStatus: changeStatusMutation.isPending,
    resendInvite: resendInviteMutation.mutateAsync,
    isResendingInvite: resendInviteMutation.isPending,
    deleteUser: deleteUserMutation.mutateAsync,
    isDeletingUser: deleteUserMutation.isPending,
  };
}

// ============================================================================
// 3. Accept Invitation Hook (`useAcceptInvite`)
// ============================================================================

export function useAcceptInvite(token?: string | null) {
  const showToast = useUiStore((s) => s.showToast);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [activated, setActivated] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const trimmedToken = token?.trim() ?? '';

  const verifyQuery = useQuery({
    queryKey: ['accept-invite', 'verify', trimmedToken],
    queryFn: () => userApi.verifyInviteToken(trimmedToken),
    enabled: Boolean(trimmedToken),
    retry: false,
  });

  const rules = useMemo(
    () => ({
      length: password.length >= 8,
      upper: /[A-Z]/.test(password),
      lower: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[@$!%*?&#^()_+=\-[\]{}|;:'",.<>/]/.test(password),
      match: password.length > 0 && password === confirmPassword,
    }),
    [confirmPassword, password],
  );

  const isPasswordValid = Boolean(
    rules.length && rules.upper && rules.lower && rules.number && rules.special && rules.match,
  );

  const acceptMutation = useMutation({
    mutationFn: () => userApi.acceptInvite({ token: trimmedToken, password }),
    onSuccess: () => {
      setSubmitError(null);
      setActivated(true);
      showToast({
        variant: 'success',
        message: 'Your account has been activated!',
      });
    },
    onError: (err) => {
      const msg = extractErrorMessage(err, 'Failed to activate account.');
      setSubmitError(msg);
      showToast({ variant: 'error', message: msg });
    },
  });

  const submitActivation = async () => {
    if (!trimmedToken) {
      setSubmitError('No invitation token was found.');
      return;
    }
    if (!isPasswordValid) {
      setSubmitError('Please satisfy all password security requirements.');
      return;
    }
    setSubmitError(null);
    await acceptMutation.mutateAsync().catch(() => undefined);
  };

  const tokenStatus = useMemo(() => {
    if (!trimmedToken) {
      return {
        valid: false,
        expired: false,
        message: 'No invitation token found in this link.',
      };
    }
    if (verifyQuery.error) {
      return {
        valid: false,
        expired: false,
        message: extractErrorMessage(
          verifyQuery.error,
          'Invalid or already used invitation link.',
        ),
      };
    }
    return verifyQuery.data ?? null;
  }, [trimmedToken, verifyQuery.data, verifyQuery.error]);

  return {
    token: trimmedToken,
    verifying: Boolean(trimmedToken) && verifyQuery.isLoading,
    tokenStatus,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    showPassword,
    setShowPassword,
    rules,
    isPasswordValid,
    submitting: acceptMutation.isPending,
    activated,
    errorMsg: submitError,
    submitActivation,
  };
}
