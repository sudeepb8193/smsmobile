import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth, useBranch, usePermission, useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { queryKeys } from '@/lib/query/queryKeys';
import {
  useAvailableCatalogServicesInfiniteQuery,
  useInfiniteStaffListQuery,
  useMyStaffProfileQuery,
  useStaffBranchAvailabilityTabQuery,
  useStaffCommissionTabQuery,
  useStaffDesignationMutations,
  useStaffDesignationsTabQuery,
  useStaffMasterQuery,
  useStaffServicesTabQuery,
  useStaffSkillsTabQuery,
} from '../api/staffDesignation.queries';
import type {
  BulkAssignServicesPayload,
  CreateOrUpdateCommissionOverridePayload,
  CreateOrUpdateDesignationPayload,
  CreateSkillPayload,
  SetBranchOverridePayload,
  UpdateServiceAssignmentPayload,
  UpdateSkillPayload,
  WorkspaceTabKey,
} from '../types';

export function useStaffDesignationDirectory() {
  const { user } = useAuth();
  const { canAccessRoute } = usePermission();
  const { selectedOrganization, selectedBranch } = useBranch();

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

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);
  const [statusFilter, setStatusFilter] = useState<string>('active');
  const [branchFilter, setBranchFilter] = useState<string>(
    selectedBranch?.id && !isSuperAdmin ? selectedBranch.id : '',
  );

  const staffListQuery = useInfiniteStaffListQuery(
    {
      organizationId: effectiveOrgId,
      search: debouncedSearch || undefined,
      employmentStatus: statusFilter,
      branchId: branchFilter || undefined,
      limit: 15,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    },
    Boolean(effectiveOrgId && !isServiceStaffOnly),
  );

  const myProfileQuery = useMyStaffProfileQuery(
    effectiveOrgId,
    Boolean(isServiceStaffOnly),
  );

  const staffList = useMemo(
    () => staffListQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [staffListQuery.data],
  );
  const totalCount = staffListQuery.data?.pages[0]?.total ?? staffList.length;

  return {
    isSuperAdmin,
    isServiceStaffOnly,
    effectiveOrgId,
    effectiveOrgName:
      selectedOrganization?.name ?? user?.organizationName ?? 'Organization',
    staffList,
    totalCount,
    myProfile: myProfileQuery.data ?? null,
    myProfileLoading: myProfileQuery.isLoading,
    myProfileError: myProfileQuery.error ? 'Unable to load your employee profile.' : null,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    branchFilter,
    setBranchFilter,
    loading: staffListQuery.isLoading,
    isRefetching: staffListQuery.isRefetching,
    isFetchingNextPage: staffListQuery.isFetchingNextPage,
    isFetchNextPageError: staffListQuery.isFetchNextPageError,
    hasNextPage: Boolean(staffListQuery.hasNextPage),
    isError: staffListQuery.isError,
    error: staffListQuery.isError ? 'Failed to load staff directory.' : null,
    loadMore: () => {
      if (staffListQuery.hasNextPage && !staffListQuery.isFetchingNextPage) {
        void staffListQuery.fetchNextPage();
      }
    },
    retryNextPage: () => {
      void staffListQuery.fetchNextPage();
    },
    refetch: () => {
      void staffListQuery.refetch();
    },
    refetchMyProfile: () => {
      void myProfileQuery.refetch();
    },
  };
}

export function useStaffDesignation(
  staffId: string,
  organizationId?: string | null,
  activeTab: WorkspaceTabKey = 'designations',
) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const isDesignationsActive = activeTab === 'designations' || !activeTab;
  const isSkillsActive = activeTab === 'skills';
  const isServicesActive = activeTab === 'services';
  const isBranchesActive = activeTab === 'branches';
  const isCommissionActive = activeTab === 'commission';

  const designationsQuery = useStaffDesignationsTabQuery(
    staffId,
    organizationId,
    isDesignationsActive,
  );
  const skillsQuery = useStaffSkillsTabQuery(staffId, organizationId, isSkillsActive);
  const servicesQuery = useStaffServicesTabQuery(
    staffId,
    organizationId,
    isServicesActive,
  );
  const catalogQuery = useAvailableCatalogServicesInfiniteQuery(
    staffId,
    organizationId,
    { limit: 30 },
    isServicesActive,
  );
  const branchAvailabilityQuery = useStaffBranchAvailabilityTabQuery(
    staffId,
    organizationId,
    isBranchesActive,
  );
  const commissionQuery = useStaffCommissionTabQuery(
    staffId,
    organizationId,
    isCommissionActive,
  );

  const mutations = useStaffDesignationMutations(staffId, organizationId);

  const availableCatalog = useMemo(
    () => catalogQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [catalogQuery.data],
  );

  const loading = useMemo(() => {
    if (isDesignationsActive) return designationsQuery.isLoading;
    if (isSkillsActive) return skillsQuery.isLoading;
    if (isServicesActive) return servicesQuery.isLoading;
    if (isBranchesActive) return branchAvailabilityQuery.isLoading;
    if (isCommissionActive) return commissionQuery.isLoading;
    return false;
  }, [
    isDesignationsActive,
    isSkillsActive,
    isServicesActive,
    isBranchesActive,
    isCommissionActive,
    designationsQuery.isLoading,
    skillsQuery.isLoading,
    servicesQuery.isLoading,
    branchAvailabilityQuery.isLoading,
    commissionQuery.isLoading,
  ]);

  const rawError =
    (isDesignationsActive ? designationsQuery.error : null) ||
    (isSkillsActive ? skillsQuery.error : null) ||
    (isServicesActive ? servicesQuery.error : null) ||
    (isBranchesActive ? branchAvailabilityQuery.error : null) ||
    (isCommissionActive ? commissionQuery.error : null) ||
    null;

  const error = rawError
    ? isSmsApiError(rawError)
      ? rawError.message
      : 'Failed to load workspace section'
    : null;

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.staffDesignation.tab(activeTab, staffId, organizationId),
    });
    if (activeTab === 'services') {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.staffDesignation.tab('catalog', staffId, organizationId),
      });
    }
  }, [activeTab, organizationId, queryClient, staffId]);

  const showErrorToast = (err: unknown, fallback: string) => {
    showToast({
      variant: 'error',
      message: isSmsApiError(err) ? err.message : fallback,
    });
  };

  // Task 6.1 actions
  const addDesignation = async (payload: CreateOrUpdateDesignationPayload) => {
    try {
      await mutations.addDesignation.mutateAsync(payload);
      showToast({ variant: 'success', message: 'Designation added successfully.' });
    } catch (err) {
      showErrorToast(err, 'Failed to add designation');
      throw err;
    }
  };

  const updateDesignation = async (
    designationId: string,
    payload: CreateOrUpdateDesignationPayload,
  ) => {
    try {
      await mutations.updateDesignation.mutateAsync({ designationId, payload });
      showToast({ variant: 'success', message: 'Designation updated successfully.' });
    } catch (err) {
      showErrorToast(err, 'Failed to update designation');
      throw err;
    }
  };

  const setPrimary = async (designationId: string) => {
    try {
      await mutations.setPrimaryDesignation.mutateAsync(designationId);
      showToast({ variant: 'success', message: 'Primary designation updated.' });
    } catch (err) {
      showErrorToast(err, 'Failed to set primary designation');
      throw err;
    }
  };

  const deleteDesignation = async (designationId: string) => {
    try {
      await mutations.deleteDesignation.mutateAsync(designationId);
      showToast({ variant: 'success', message: 'Designation removed.' });
    } catch (err) {
      showErrorToast(err, 'Failed to remove designation');
      throw err;
    }
  };

  // Task 6.2 actions
  const addSkill = async (payload: CreateSkillPayload) => {
    try {
      await mutations.addSkill.mutateAsync(payload);
      showToast({ variant: 'success', message: 'Skill added successfully.' });
    } catch (err) {
      showErrorToast(err, 'Failed to add skill');
      throw err;
    }
  };

  const updateSkill = async (skillId: string, payload: UpdateSkillPayload) => {
    try {
      await mutations.updateSkill.mutateAsync({ skillId, payload });
      showToast({ variant: 'success', message: 'Skill updated successfully.' });
    } catch (err) {
      showErrorToast(err, 'Failed to update skill');
      throw err;
    }
  };

  const verifySkill = async (skillId: string, note?: string) => {
    try {
      await mutations.verifySkill.mutateAsync({ skillId, note });
      showToast({ variant: 'success', message: 'Skill verified.' });
    } catch (err) {
      showErrorToast(err, 'Failed to verify skill');
      throw err;
    }
  };

  const rejectSkill = async (skillId: string, reason?: string) => {
    try {
      await mutations.rejectSkill.mutateAsync({ skillId, reason });
      showToast({ variant: 'info', message: 'Skill verification rejected.' });
    } catch (err) {
      showErrorToast(err, 'Failed to reject skill verification');
      throw err;
    }
  };

  const deleteSkill = async (skillId: string) => {
    try {
      await mutations.deleteSkill.mutateAsync(skillId);
      showToast({ variant: 'success', message: 'Skill removed.' });
    } catch (err) {
      showErrorToast(err, 'Failed to remove skill');
      throw err;
    }
  };

  // Task 6.3 actions
  const assignBulk = async (payload: BulkAssignServicesPayload) => {
    try {
      await mutations.assignBulk.mutateAsync(payload);
      showToast({ variant: 'success', message: 'Services assigned successfully.' });
    } catch (err) {
      showErrorToast(err, 'Failed to assign services');
      throw err;
    }
  };

  const updateAssignment = async (
    assignmentId: string,
    payload: UpdateServiceAssignmentPayload,
  ) => {
    try {
      await mutations.updateAssignment.mutateAsync({ assignmentId, payload });
      showToast({ variant: 'success', message: 'Service assignment updated.' });
    } catch (err) {
      showErrorToast(err, 'Failed to update service assignment');
      throw err;
    }
  };

  const unassign = async (assignmentId: string) => {
    try {
      await mutations.unassign.mutateAsync(assignmentId);
      showToast({ variant: 'success', message: 'Service unassigned.' });
    } catch (err) {
      showErrorToast(err, 'Failed to unassign service');
      throw err;
    }
  };

  // Task 6.4 actions
  const setBranchOverride = async (
    staffServiceId: string,
    payload: SetBranchOverridePayload,
  ) => {
    try {
      await mutations.setBranchOverride.mutateAsync({ staffServiceId, payload });
      showToast({
        variant: 'success',
        message: 'Branch availability exception saved.',
      });
    } catch (err) {
      showErrorToast(err, 'Failed to save branch exception');
      throw err;
    }
  };

  const removeBranchOverride = async (staffServiceId: string, branchId: string) => {
    try {
      await mutations.removeBranchOverride.mutateAsync({ staffServiceId, branchId });
      showToast({
        variant: 'success',
        message: 'Default branch availability restored.',
      });
    } catch (err) {
      showErrorToast(err, 'Failed to restore default availability');
      throw err;
    }
  };

  // Task 6.5 actions
  const setCommissionEligible = async (isEligible: boolean) => {
    try {
      await mutations.setCommissionEligible.mutateAsync(isEligible);
      showToast({
        variant: 'success',
        message: isEligible
          ? 'Commission eligibility enabled.'
          : 'Commission eligibility disabled.',
      });
    } catch (err) {
      showErrorToast(err, 'Failed to update commission eligibility');
      throw err;
    }
  };

  const createCommOverride = async (
    payload: CreateOrUpdateCommissionOverridePayload,
  ) => {
    try {
      await mutations.createCommOverride.mutateAsync(payload);
      showToast({ variant: 'success', message: 'Commission override created.' });
    } catch (err) {
      showErrorToast(err, 'Failed to create commission override');
      throw err;
    }
  };

  const updateCommOverride = async (
    overrideId: string,
    payload: Partial<CreateOrUpdateCommissionOverridePayload>,
  ) => {
    try {
      await mutations.updateCommOverride.mutateAsync({ overrideId, payload });
      showToast({ variant: 'success', message: 'Commission override updated.' });
    } catch (err) {
      showErrorToast(err, 'Failed to update commission override');
      throw err;
    }
  };

  const deleteCommOverride = async (overrideId: string) => {
    try {
      await mutations.deleteCommOverride.mutateAsync(overrideId);
      showToast({ variant: 'success', message: 'Commission override deleted.' });
    } catch (err) {
      showErrorToast(err, 'Failed to delete commission override');
      throw err;
    }
  };

  return {
    loading,
    error,
    refresh,
    designationsData: designationsQuery.data ?? {
      designations: [],
      primaryDesignation: null,
    },
    skillsData: skillsQuery.data ?? {
      skills: [],
      totalSkills: 0,
      verifiedCount: 0,
    },
    servicesData: servicesQuery.data ?? {
      assignments: [],
      totalAssigned: 0,
      activeCount: 0,
    },
    availableCatalog,
    hasMoreCatalog: Boolean(catalogQuery.hasNextPage),
    isFetchingMoreCatalog: catalogQuery.isFetchingNextPage,
    loadMoreCatalog: () => {
      if (catalogQuery.hasNextPage && !catalogQuery.isFetchingNextPage) {
        void catalogQuery.fetchNextPage();
      }
    },
    branchAvailabilityData: branchAvailabilityQuery.data ?? {
      assignedBranches: [],
      matrix: [],
    },
    commissionData: commissionQuery.data ?? {
      isCommissionEligible: true,
      overrides: [],
      resolvedServices: [],
    },
    addDesignation,
    updateDesignation,
    setPrimary,
    deleteDesignation,
    addSkill,
    updateSkill,
    verifySkill,
    rejectSkill,
    deleteSkill,
    assignBulk,
    updateAssignment,
    unassign,
    setBranchOverride,
    removeBranchOverride,
    setCommissionEligible,
    createCommOverride,
    updateCommOverride,
    deleteCommOverride,
  };
}

export function useStaffWorkspaceProfile(
  staffId: string,
  initialTab?: string | null,
) {
  const { user } = useAuth();
  const { selectedOrganization } = useBranch();

  const isSuperAdmin = usePermission().canAccessRoute({
    allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
  });
  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? null
    : user?.organizationId ?? selectedOrganization?.id ?? null;

  const staffQuery = useStaffMasterQuery(staffId, effectiveOrgId);
  const staff = staffQuery.data ?? null;

  const { can } = usePermission(staff?.homeBranchId ?? undefined);
  const canViewDesignations = can('staff_designation.view');
  const canViewSkills = can('staff_skill_rating.view');
  const canViewServices = can('staff_service.view');
  const canViewBranches = can('staff_service_branch.view');
  const canViewCommission = can('staff_commission.view');

  const allowedTabs = useMemo(() => {
    const tabs: WorkspaceTabKey[] = [];
    if (canViewDesignations) tabs.push('designations');
    if (canViewSkills) tabs.push('skills');
    if (canViewServices) tabs.push('services');
    if (canViewBranches) tabs.push('branches');
    if (canViewCommission) tabs.push('commission');
    return tabs;
  }, [
    canViewDesignations,
    canViewSkills,
    canViewServices,
    canViewBranches,
    canViewCommission,
  ]);

  const [selectedTab, setSelectedTab] = useState<WorkspaceTabKey>(
    () => (initialTab as WorkspaceTabKey) || allowedTabs[0] || 'designations',
  );

  const activeTab = useMemo<WorkspaceTabKey>(() => {
    if (allowedTabs.length > 0 && !allowedTabs.includes(selectedTab)) {
      return allowedTabs[0] ?? 'designations';
    }
    return selectedTab;
  }, [allowedTabs, selectedTab]);

  return {
    effectiveOrgId,
    staff,
    staffLoading: staffQuery.isLoading,
    staffError: staffQuery.isError
      ? isSmsApiError(staffQuery.error)
        ? staffQuery.error.message
        : 'Employee record not found or outside your scope.'
      : null,
    refetchStaff: () => void staffQuery.refetch(),
    canViewDesignations,
    canViewSkills,
    canViewServices,
    canViewBranches,
    canViewCommission,
    allowedTabs,
    activeTab,
    setActiveTab: setSelectedTab,
  };
}
