import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { staffSchedulingApi } from './staffScheduling.api';

export function useSchedulingOverviewQuery(
  organizationId: string | null,
  branchId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffScheduling.tab('overview', organizationId, branchId),
    queryFn: () =>
      staffSchedulingApi.fetchSchedulingOverview(
        { branchId: branchId || undefined },
        organizationId,
      ),
    enabled: Boolean(organizationId && enabled),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useShiftTemplatesQuery(
  organizationId: string | null,
  branchId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffScheduling.tab('templates', organizationId, branchId),
    queryFn: () =>
      staffSchedulingApi.fetchShiftTemplates(
        { branchId: branchId || undefined, status: 'all' },
        organizationId,
      ),
    enabled: Boolean(organizationId && enabled),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useBranchTeamScheduleQuery(
  organizationId: string | null,
  branchId: string,
  weekStartDate: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffScheduling.tab(
      'teamSchedule',
      organizationId,
      branchId,
      { weekStartDate },
    ),
    queryFn: () =>
      staffSchedulingApi.fetchBranchTeamSchedule(
        branchId,
        weekStartDate,
        organizationId,
      ),
    enabled: Boolean(organizationId && branchId && enabled),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useAvailabilityPreferencesQuery(
  organizationId: string | null,
  branchId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffScheduling.tab(
      'preferences',
      organizationId,
      branchId,
    ),
    queryFn: () =>
      staffSchedulingApi.fetchAvailabilityPreferences(
        { branchId: branchId || undefined },
        organizationId,
      ),
    enabled: Boolean(organizationId && enabled),
    staleTime: 60_000,
  });
}

export function useScheduleOverridesQuery(
  organizationId: string | null,
  branchId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffScheduling.tab('overrides', organizationId, branchId),
    queryFn: () =>
      staffSchedulingApi.fetchScheduleOverrides(
        { branchId: branchId || undefined },
        organizationId,
      ),
    enabled: Boolean(organizationId && enabled),
    staleTime: 60_000,
  });
}

export function useBlockedTimesQuery(
  organizationId: string | null,
  branchId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffScheduling.tab(
      'blockedTimes',
      organizationId,
      branchId,
    ),
    queryFn: () =>
      staffSchedulingApi.fetchBlockedTimes(
        { branchId: branchId || undefined },
        organizationId,
      ),
    enabled: Boolean(organizationId && enabled),
    staleTime: 60_000,
  });
}
