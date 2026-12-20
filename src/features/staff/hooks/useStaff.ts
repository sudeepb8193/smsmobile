import { useEffect, useMemo, useState } from 'react';
import { useAuth, useBranch, usePermission, useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import {
  useInfiniteStaffDirectoryQuery,
  useStaffDetailQuery,
  useStaffMutations,
} from '../api/staff.queries';
import type { EmploymentStatus } from '../types';

export function useStaffDirectory() {
  const { user } = useAuth();
  const { canAccessRoute } = usePermission();
  const { selectedOrganization, selectedBranch } = useBranch();
  const { showToast } = useToast();

  const isSuperAdmin = canAccessRoute({
    allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
  });
  const isServiceStaffOnly =
    canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.SERVICE_STAFF] }) &&
    !canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      ],
    });

  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? null
    : user?.organizationId ?? selectedOrganization?.id ?? null;

  const activeBranchId = !isSuperAdmin ? selectedBranch?.id ?? '' : '';

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed === debouncedSearch) return;
    const t = setTimeout(() => setDebouncedSearch(trimmed), 350);
    return () => clearTimeout(t);
  }, [searchQuery, debouncedSearch]);

  const [statusFilter, setStatusFilter] = useState<string>('');

  const listQuery = useInfiniteStaffDirectoryQuery(
    {
      organizationId: effectiveOrgId,
      branchId: activeBranchId || undefined,
      search: debouncedSearch || undefined,
      employmentStatus: statusFilter || undefined,
      limit: 15,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    },
    Boolean(effectiveOrgId && !isServiceStaffOnly),
  );

  const mutations = useStaffMutations(effectiveOrgId);

  const staffList = useMemo(
    () => listQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [listQuery.data],
  );
  const totalCount = listQuery.data?.pages[0]?.total ?? staffList.length;

  const updateStatus = async (
    staffId: string,
    status: EmploymentStatus,
    reason?: string,
  ) => {
    try {
      await mutations.updateStatus.mutateAsync({ targetStaffId: staffId, status, reason });
      showToast({
        variant: 'success',
        message: `Employee status updated to ${status.replace(/_/g, ' ')}.`,
      });
    } catch (err) {
      showToast({
        variant: 'error',
        message: isSmsApiError(err) ? err.message : 'Failed to update employee status',
      });
      throw err;
    }
  };

  const linkUser = async (staffId: string, userId: string) => {
    try {
      await mutations.linkUser.mutateAsync({ targetStaffId: staffId, userId });
      showToast({
        variant: 'success',
        message: 'User account linked to employee successfully.',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        message: isSmsApiError(err) ? err.message : 'Failed to link user account',
      });
      throw err;
    }
  };

  const removeStaff = async (staffId: string, staffName?: string) => {
    try {
      await mutations.deleteStaff.mutateAsync(staffId);
      showToast({
        variant: 'success',
        message: `Employee "${staffName || 'Profile'}" removed/terminated successfully.`,
      });
    } catch (err) {
      showToast({
        variant: 'error',
        message: isSmsApiError(err) ? err.message : 'Failed to terminate employee',
      });
      throw err;
    }
  };

  return {
    isSuperAdmin,
    isServiceStaffOnly,
    effectiveOrgId,
    effectiveOrgName:
      selectedOrganization?.name ?? user?.organizationName ?? 'Organization',
    currentBranch: selectedBranch,
    staffList,
    totalCount,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    loading: listQuery.isLoading,
    isRefetching: listQuery.isRefetching,
    isFetchingNextPage: listQuery.isFetchingNextPage,
    isFetchNextPageError: listQuery.isFetchNextPageError,
    hasNextPage: Boolean(listQuery.hasNextPage),
    isError: listQuery.isError,
    error: listQuery.isError
      ? isSmsApiError(listQuery.error)
        ? listQuery.error.message
        : 'Failed to load employees'
      : null,
    loadMore: () => {
      if (listQuery.hasNextPage && !listQuery.isFetchingNextPage) {
        void listQuery.fetchNextPage();
      }
    },
    retryNextPage: () => {
      void listQuery.fetchNextPage();
    },
    refetch: () => {
      void listQuery.refetch();
    },
    updateStatus,
    linkUser,
    removeStaff,
    isActionPending:
      mutations.updateStatus.isPending ||
      mutations.linkUser.isPending ||
      mutations.deleteStaff.isPending,
  };
}

export function useStaffDetail(staffId: string) {
  const { user } = useAuth();
  const { canAccessRoute } = usePermission();
  const { selectedOrganization } = useBranch();
  const { showToast } = useToast();

  const isSuperAdmin = canAccessRoute({
    allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
  });
  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? null
    : user?.organizationId ?? selectedOrganization?.id ?? null;

  const detailQuery = useStaffDetailQuery(staffId, effectiveOrgId, Boolean(staffId));
  const mutations = useStaffMutations(effectiveOrgId, staffId);

  const showError = (err: unknown, fallback: string) => {
    showToast({
      variant: 'error',
      message: isSmsApiError(err) ? err.message : fallback,
    });
  };

  return {
    effectiveOrgId,
    staff: detailQuery.data ?? null,
    loading: detailQuery.isLoading,
    isError: detailQuery.isError,
    error: detailQuery.isError
      ? isSmsApiError(detailQuery.error)
        ? detailQuery.error.message
        : 'Failed to load employee profile'
      : null,
    refetch: () => void detailQuery.refetch(),
    updateStatus: async (status: EmploymentStatus, reason?: string) => {
      try {
        await mutations.updateStatus.mutateAsync({
          targetStaffId: staffId,
          status,
          reason,
        });
        showToast({
          variant: 'success',
          message: `Employee status updated to ${status.replace(/_/g, ' ')}.`,
        });
      } catch (err) {
        showError(err, 'Failed to update employee status');
        throw err;
      }
    },
    linkUser: async (userId: string) => {
      try {
        await mutations.linkUser.mutateAsync({ targetStaffId: staffId, userId });
        showToast({
          variant: 'success',
          message: 'User account linked to employee successfully.',
        });
      } catch (err) {
        showError(err, 'Failed to link user account');
        throw err;
      }
    },
    unlinkUser: async () => {
      try {
        await mutations.unlinkUser.mutateAsync(staffId);
        showToast({
          variant: 'success',
          message: 'User account unlinked from employee.',
        });
      } catch (err) {
        showError(err, 'Failed to unlink user account');
        throw err;
      }
    },
    unlinkingUser: mutations.unlinkUser.isPending,
    deleteStaff: async () => {
      try {
        await mutations.deleteStaff.mutateAsync(staffId);
        showToast({
          variant: 'success',
          message: 'Employee terminated successfully.',
        });
      } catch (err) {
        showError(err, 'Failed to terminate employee');
        throw err;
      }
    },
    upsertContacts: async (payload: Parameters<typeof mutations.upsertContacts.mutateAsync>[0]) => {
      try {
        await mutations.upsertContacts.mutateAsync(payload);
        showToast({
          variant: 'success',
          message: 'Contact details updated successfully.',
        });
      } catch (err) {
        showError(err, 'Failed to update contact details');
        throw err;
      }
    },
    createEmergencyContact: async (
      payload: Parameters<typeof mutations.createEmergencyContact.mutateAsync>[0],
    ) => {
      try {
        await mutations.createEmergencyContact.mutateAsync(payload);
        showToast({ variant: 'success', message: 'Emergency contact added.' });
      } catch (err) {
        showError(err, 'Failed to add emergency contact');
        throw err;
      }
    },
    updateEmergencyContact: async (
      contactId: string,
      payload: Parameters<typeof mutations.updateEmergencyContact.mutateAsync>[0]['payload'],
    ) => {
      try {
        await mutations.updateEmergencyContact.mutateAsync({ contactId, payload });
        showToast({ variant: 'success', message: 'Emergency contact updated.' });
      } catch (err) {
        showError(err, 'Failed to update emergency contact');
        throw err;
      }
    },
    deleteEmergencyContact: async (contactId: string) => {
      try {
        await mutations.deleteEmergencyContact.mutateAsync(contactId);
        showToast({ variant: 'success', message: 'Emergency contact removed.' });
      } catch (err) {
        showError(err, 'Failed to remove emergency contact');
        throw err;
      }
    },
    createEmploymentHistory: async (
      payload: Parameters<typeof mutations.createEmploymentHistory.mutateAsync>[0],
    ) => {
      try {
        await mutations.createEmploymentHistory.mutateAsync(payload);
        showToast({ variant: 'success', message: 'Employment change recorded.' });
      } catch (err) {
        showError(err, 'Failed to record employment change');
        throw err;
      }
    },
    createQualification: async (
      payload: Parameters<typeof mutations.createQualification.mutateAsync>[0],
    ) => {
      try {
        await mutations.createQualification.mutateAsync(payload);
        showToast({
          variant: 'success',
          message:
            payload.recordType === 'skill_tag'
              ? 'Skill tag added.'
              : 'Qualification added.',
        });
      } catch (err) {
        showError(err, 'Failed to save qualification');
        throw err;
      }
    },
    deleteQualification: async (qualificationId: string) => {
      try {
        await mutations.deleteQualification.mutateAsync(qualificationId);
        showToast({ variant: 'success', message: 'Record removed successfully.' });
      } catch (err) {
        showError(err, 'Failed to remove record');
        throw err;
      }
    },
    createDocument: async (
      payload: Parameters<typeof mutations.createDocument.mutateAsync>[0],
    ) => {
      try {
        await mutations.createDocument.mutateAsync(payload);
        showToast({ variant: 'success', message: 'Document uploaded successfully.' });
      } catch (err) {
        showError(err, 'Failed to upload document');
        throw err;
      }
    },
    deleteDocument: async (documentId: string) => {
      try {
        await mutations.deleteDocument.mutateAsync(documentId);
        showToast({ variant: 'success', message: 'Document deleted.' });
      } catch (err) {
        showError(err, 'Failed to delete document');
        throw err;
      }
    },
    addSecondaryBranch: async (
      payload: Parameters<typeof mutations.addSecondaryBranch.mutateAsync>[0],
    ) => {
      try {
        await mutations.addSecondaryBranch.mutateAsync(payload);
        showToast({ variant: 'success', message: 'Secondary branch assigned.' });
      } catch (err) {
        showError(err, 'Failed to assign secondary branch');
        throw err;
      }
    },
    endSecondaryBranch: async (assignmentId: string) => {
      try {
        await mutations.endSecondaryBranch.mutateAsync(assignmentId);
        showToast({
          variant: 'success',
          message: 'Secondary branch assignment ended.',
        });
      } catch (err) {
        showError(err, 'Failed to end branch assignment');
        throw err;
      }
    },
    transferHomeBranch: async (
      payload: Parameters<typeof mutations.transferHomeBranch.mutateAsync>[0],
    ) => {
      try {
        await mutations.transferHomeBranch.mutateAsync(payload);
        showToast({
          variant: 'success',
          message: 'Home branch transfer scheduled/completed.',
        });
      } catch (err) {
        showError(err, 'Failed to transfer home branch');
        throw err;
      }
    },
    actionLoading:
      mutations.updateStatus.isPending ||
      mutations.linkUser.isPending ||
      mutations.deleteStaff.isPending ||
      mutations.upsertContacts.isPending ||
      mutations.createEmploymentHistory.isPending ||
      mutations.createQualification.isPending ||
      mutations.createDocument.isPending ||
      mutations.addSecondaryBranch.isPending ||
      mutations.endSecondaryBranch.isPending ||
      mutations.transferHomeBranch.isPending,
  };
}
