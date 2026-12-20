import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth, useBranch } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { OFFICIAL_ROLE_SLUGS, hasRole } from '@/lib/permissions';
import { queryKeys } from '@/lib/query/queryKeys';
import { staffApi } from '@/features/staff';
import {
  useAttendanceOverviewQuery,
  useCurrentlyCheckedInQuery,
  useDailyAttendanceInfiniteQuery,
  useEffectivePolicyQuery,
  useMonthlySummaryQuery,
  useMyAttendanceInfiniteQuery,
  useMyCorrectionsQuery,
  usePendingCorrectionsInfiniteQuery,
  usePeriodReviewQuery,
} from '../api/staffAttendance.queries';
import type { AttendanceStaffOption, AttendanceTabKey } from '../types';
import { getMonthStartYmd, getTodayYmd } from '../utils';

export interface UseStaffAttendanceOptions {
  activeTab: AttendanceTabKey;
  selectedDate: string;
  statusFilter: string;
  searchQuery: string;
  periodStart: string;
  periodEnd: string;
  reportYear: number;
  reportMonth: number;
  loadStaffList?: boolean;
}

export function useStaffAttendance(options: UseStaffAttendanceOptions) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { branches, selectedBranch, selectedOrganization } = useBranch();

  const isSuperAdmin = hasRole(user, [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN]);
  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? null
    : user?.organizationId ?? selectedOrganization?.id ?? null;

  const [branchOverrideId, setBranchOverrideId] = useState<string>('');

  const selectedBranchId = useMemo(
    () => branchOverrideId || selectedBranch?.id || branches[0]?.id || '',
    [branchOverrideId, selectedBranch?.id, branches],
  );

  const overviewQuery = useAttendanceOverviewQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    options.activeTab === 'overview',
  );

  const currentlyCheckedInQuery = useCurrentlyCheckedInQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    options.activeTab === 'overview' ||
      options.activeTab === 'kiosk' ||
      options.activeTab === 'daily',
  );

  const dailyQuery = useDailyAttendanceInfiniteQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    {
      date: options.selectedDate,
      status: options.statusFilter,
      search: options.searchQuery,
      limit: 15,
    },
    options.activeTab === 'daily',
  );

  const myAttendanceQuery = useMyAttendanceInfiniteQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    options.activeTab === 'my-attendance',
    15,
  );

  const policyQuery = useEffectivePolicyQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    options.activeTab === 'settings' || options.activeTab === 'daily',
  );

  const correctionsQuery = usePendingCorrectionsInfiniteQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    {
      search: options.searchQuery,
      limit: 15,
    },
    options.activeTab === 'corrections',
  );

  const myCorrectionsQuery = useMyCorrectionsQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    options.activeTab === 'my-attendance',
  );

  const periodReviewQuery = usePeriodReviewQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    options.periodStart,
    options.periodEnd,
    options.activeTab === 'approvals',
  );

  const monthlySummaryQuery = useMonthlySummaryQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    options.reportYear,
    options.reportMonth,
    options.activeTab === 'reports',
  );

  const staffQuery = useQuery({
    queryKey: queryKeys.staff.list(effectiveOrgId, {
      branchId: selectedBranchId || undefined,
      employmentStatus: 'active',
      limit: 100,
    }),
    queryFn: () =>
      staffApi.fetchStaffList({
        organizationId: effectiveOrgId,
        branchId: selectedBranchId || undefined,
        employmentStatus: 'active',
        limit: 100,
      }),
    enabled: Boolean(effectiveOrgId) && Boolean(options.loadStaffList),
    staleTime: 5 * 60_000,
  });

  const staffList = useMemo<AttendanceStaffOption[]>(() => {
    const items = staffQuery.data?.items ?? [];
    return items.map((s) => ({
      id: s.id,
      fullName: s.fullName,
      employeeCode: s.employeeCode,
    }));
  }, [staffQuery.data]);

  const invalidateAttendance = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.staffAttendance.all,
    });
  }, [queryClient]);

  const activeError =
    (options.activeTab === 'overview' ? overviewQuery.error : null) ??
    (options.activeTab === 'daily' ? dailyQuery.error : null) ??
    (options.activeTab === 'corrections' ? correctionsQuery.error : null) ??
    (options.activeTab === 'approvals' ? periodReviewQuery.error : null) ??
    (options.activeTab === 'reports' ? monthlySummaryQuery.error : null) ??
    (options.activeTab === 'settings' ? policyQuery.error : null);

  const errorMessage = activeError
    ? isSmsApiError(activeError)
      ? activeError.message
      : 'Unable to load attendance data.'
    : null;

  return {
    effectiveOrgId,
    branches,
    selectedBranchId,
    setSelectedBranchId: setBranchOverrideId,
    staffList,
    overviewQuery,
    currentlyCheckedInQuery,
    dailyQuery,
    myAttendanceQuery,
    policyQuery,
    correctionsQuery,
    myCorrectionsQuery,
    periodReviewQuery,
    monthlySummaryQuery,
    errorMessage,
    invalidateAttendance,
  };
}

export function getDefaultAttendanceDates() {
  const now = new Date();
  return {
    today: getTodayYmd(),
    monthStart: getMonthStartYmd(),
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  };
}
