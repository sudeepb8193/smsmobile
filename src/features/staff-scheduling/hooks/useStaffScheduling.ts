import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth, useBranch } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { OFFICIAL_ROLE_SLUGS, hasRole } from '@/lib/permissions';
import { queryKeys } from '@/lib/query/queryKeys';
import { staffApi } from '@/features/staff';
import {
  useAvailabilityPreferencesQuery,
  useBlockedTimesQuery,
  useBranchTeamScheduleQuery,
  useScheduleOverridesQuery,
  useSchedulingOverviewQuery,
  useShiftTemplatesQuery,
} from '../api/staffScheduling.queries';
import type { SchedulingStaffRef, SchedulingTabKey } from '../types';
import { getInitialMonday } from '../utils';

export function useStaffScheduling(currentTab: SchedulingTabKey = 'overview') {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { branches, selectedBranch, selectedOrganization } = useBranch();

  const isSuperAdmin = hasRole(user, [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN]);
  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? null
    : user?.organizationId ?? selectedOrganization?.id ?? null;

  const [branchOverrideId, setBranchOverrideId] = useState<string>('');
  const [selectedWeekStartDate, setSelectedWeekStartDate] = useState<string>(
    getInitialMonday,
  );

  const selectedBranchId = useMemo(
    () =>
      branchOverrideId ||
      selectedBranch?.id ||
      branches[0]?.id ||
      '',
    [branchOverrideId, selectedBranch?.id, branches],
  );

  const overviewQuery = useSchedulingOverviewQuery(
    effectiveOrgId,
    selectedBranchId,
    currentTab === 'overview',
  );

  const templatesQuery = useShiftTemplatesQuery(
    effectiveOrgId,
    selectedBranchId,
    currentTab === 'templates' || currentTab === 'weekly',
  );

  const teamScheduleQuery = useBranchTeamScheduleQuery(
    effectiveOrgId,
    selectedBranchId,
    selectedWeekStartDate,
    currentTab === 'weekly',
  );

  const preferencesQuery = useAvailabilityPreferencesQuery(
    effectiveOrgId,
    selectedBranchId,
    currentTab === 'preferences' || currentTab === 'weekly',
  );

  const overridesQuery = useScheduleOverridesQuery(
    effectiveOrgId,
    selectedBranchId,
    currentTab === 'overrides',
  );

  const blockedTimesQuery = useBlockedTimesQuery(
    effectiveOrgId,
    selectedBranchId,
    currentTab === 'blocked',
  );

  const staffQuery = useQuery({
    queryKey: queryKeys.staff.list(effectiveOrgId, {
      branchId: selectedBranchId || undefined,
      employmentStatus: 'active',
      limit: 50,
    }),
    queryFn: () =>
      staffApi.fetchStaffList({
        organizationId: effectiveOrgId,
        branchId: selectedBranchId || undefined,
        employmentStatus: 'active',
        limit: 50,
      }),
    enabled: Boolean(effectiveOrgId),
    staleTime: 5 * 60_000,
  });

  const staffList = useMemo<SchedulingStaffRef[]>(() => {
    const items = staffQuery.data?.items ?? [];
    return items.map((s) => ({
      id: s.id,
      fullName: s.fullName,
      employeeCode: s.employeeCode,
      profilePhotoUrl: s.profilePhotoUrl,
      primaryDesignation:
        s.currentDesignation || s.currentEmployment?.designation || 'Staff Member',
      homeBranchId: s.homeBranchId,
      homeBranch: s.homeBranch
        ? { id: s.homeBranch.id, name: s.homeBranch.name, code: s.homeBranch.code }
        : null,
      user: s.user
        ? {
            id: s.user.id,
            email: s.user.email,
            displayName: s.user.displayName,
          }
        : null,
    }));
  }, [staffQuery.data]);

  const loading = useMemo(() => {
    switch (currentTab) {
      case 'overview':
        return overviewQuery.isLoading;
      case 'templates':
        return templatesQuery.isLoading;
      case 'weekly':
        return teamScheduleQuery.isLoading || templatesQuery.isLoading;
      case 'preferences':
        return preferencesQuery.isLoading;
      case 'overrides':
        return overridesQuery.isLoading;
      case 'blocked':
        return blockedTimesQuery.isLoading;
      default:
        return false;
    }
  }, [
    currentTab,
    overviewQuery.isLoading,
    templatesQuery.isLoading,
    teamScheduleQuery.isLoading,
    preferencesQuery.isLoading,
    overridesQuery.isLoading,
    blockedTimesQuery.isLoading,
  ]);

  const rawError =
    (currentTab === 'overview' && overviewQuery.error) ||
    (currentTab === 'templates' && templatesQuery.error) ||
    (currentTab === 'weekly' && (teamScheduleQuery.error || templatesQuery.error)) ||
    (currentTab === 'preferences' && preferencesQuery.error) ||
    (currentTab === 'overrides' && overridesQuery.error) ||
    (currentTab === 'blocked' && blockedTimesQuery.error) ||
    null;

  const error = rawError
    ? isSmsApiError(rawError)
      ? rawError.message
      : rawError instanceof Error
        ? rawError.message
        : 'Failed to load scheduling data'
    : null;

  const loadOverview = useCallback(() => overviewQuery.refetch(), [overviewQuery]);
  const loadTemplates = useCallback(() => templatesQuery.refetch(), [templatesQuery]);
  const loadTeamSchedule = useCallback(() => teamScheduleQuery.refetch(), [teamScheduleQuery]);
  const loadPreferences = useCallback(() => preferencesQuery.refetch(), [preferencesQuery]);
  const loadOverrides = useCallback(() => overridesQuery.refetch(), [overridesQuery]);
  const loadBlockedTimes = useCallback(() => blockedTimesQuery.refetch(), [blockedTimesQuery]);
  const refetchStaffMembers = useCallback(() => staffQuery.refetch(), [staffQuery]);

  const invalidateSchedulingCache = useCallback(
    (tabName?: string) => {
      if (tabName) {
        void queryClient.invalidateQueries({
          queryKey: [...queryKeys.staffScheduling.all, tabName],
        });
      } else {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.staffScheduling.all,
        });
      }
    },
    [queryClient],
  );

  return {
    effectiveOrgId,
    branches,
    selectedBranchId,
    setSelectedBranchId: setBranchOverrideId,
    selectedWeekStartDate,
    setSelectedWeekStartDate,
    staffList,
    staffLoading: staffQuery.isLoading,
    loading,
    error,
    overview: overviewQuery.data ?? null,
    templates: templatesQuery.data ?? [],
    teamSchedule: teamScheduleQuery.data ?? null,
    preferences: preferencesQuery.data ?? [],
    overrides: overridesQuery.data ?? [],
    blockedTimes: blockedTimesQuery.data ?? [],
    loadOverview,
    loadTemplates,
    loadTeamSchedule,
    loadPreferences,
    loadOverrides,
    loadBlockedTimes,
    refetchStaffMembers,
    invalidateSchedulingCache,
  };
}
