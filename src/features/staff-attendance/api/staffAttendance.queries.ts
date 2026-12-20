import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { staffAttendanceApi } from './staffAttendance.api';

export function useAttendanceOverviewQuery(
  orgId: string | null,
  branchId: string | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffAttendance.tab('overview', orgId, branchId),
    queryFn: () =>
      staffAttendanceApi.fetchAttendanceOverview({ branchId }, orgId),
    enabled: Boolean(orgId) && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useDailyAttendanceInfiniteQuery(
  orgId: string | null,
  branchId: string | undefined,
  params: { date?: string; status?: string; search?: string; limit?: number },
  enabled: boolean,
) {
  const limit = params.limit ?? 15;
  return useInfiniteQuery({
    queryKey: queryKeys.staffAttendance.tab('daily', orgId, branchId, {
      date: params.date ?? '',
      status: params.status ?? '',
      search: params.search ?? '',
      limit,
    }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      staffAttendanceApi.fetchDailyAttendance(
        {
          branchId,
          date: params.date,
          status: params.status || undefined,
          search: params.search || undefined,
          page: pageParam,
          limit,
        },
        orgId,
      ),
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
    enabled: Boolean(orgId) && enabled,
  });
}

export function useCurrentlyCheckedInQuery(
  orgId: string | null,
  branchId: string | undefined,
  enabled: boolean,
  refetchIntervalMs = 30_000,
) {
  return useQuery({
    queryKey: queryKeys.staffAttendance.tab('currently-in', orgId, branchId),
    queryFn: () => staffAttendanceApi.fetchCurrentlyCheckedIn(branchId, orgId),
    enabled: Boolean(orgId) && enabled,
    refetchInterval: enabled ? refetchIntervalMs : false,
  });
}

export function useMyAttendanceInfiniteQuery(
  orgId: string | null,
  branchId: string | undefined,
  enabled: boolean,
  limit = 15,
) {
  return useInfiniteQuery({
    queryKey: queryKeys.staffAttendance.tab('my-attendance', orgId, branchId, {
      limit,
    }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      staffAttendanceApi.fetchMyAttendance({ page: pageParam, limit }, orgId),
    getNextPageParam: (lastPage) => {
      if (Array.isArray(lastPage.history)) return undefined;
      return lastPage.history.page < lastPage.history.totalPages
        ? lastPage.history.page + 1
        : undefined;
    },
    enabled: Boolean(orgId) && enabled,
    retry: false,
  });
}

export function useEffectivePolicyQuery(
  orgId: string | null,
  branchId: string | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffAttendance.tab('policy', orgId, branchId),
    queryFn: () => staffAttendanceApi.fetchEffectivePolicy(branchId, orgId),
    enabled: Boolean(orgId) && enabled,
  });
}

export function usePendingCorrectionsInfiniteQuery(
  orgId: string | null,
  branchId: string | undefined,
  params: { search?: string; limit?: number },
  enabled: boolean,
) {
  const limit = params.limit ?? 15;
  return useInfiniteQuery({
    queryKey: queryKeys.staffAttendance.tab('corrections', orgId, branchId, {
      search: params.search ?? '',
      limit,
    }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      staffAttendanceApi.fetchPendingCorrections(
        {
          branchId,
          search: params.search || undefined,
          page: pageParam,
          limit,
        },
        orgId,
      ),
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
    enabled: Boolean(orgId) && enabled,
  });
}

export function useMyCorrectionsQuery(
  orgId: string | null,
  branchId: string | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffAttendance.tab('my-corrections', orgId, branchId),
    queryFn: () => staffAttendanceApi.fetchMyCorrections({ page: 1, limit: 20 }, orgId),
    enabled: Boolean(orgId) && enabled,
  });
}

export function usePeriodReviewQuery(
  orgId: string | null,
  branchId: string | undefined,
  periodStart: string,
  periodEnd: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffAttendance.tab('approvals', orgId, branchId, {
      periodStart,
      periodEnd,
    }),
    queryFn: () =>
      staffAttendanceApi.fetchPeriodReview(
        branchId ?? '',
        periodStart,
        periodEnd,
        orgId,
      ),
    enabled:
      Boolean(orgId) &&
      Boolean(branchId) &&
      Boolean(periodStart) &&
      Boolean(periodEnd) &&
      enabled,
    placeholderData: keepPreviousData,
  });
}

export function useMonthlySummaryQuery(
  orgId: string | null,
  branchId: string | undefined,
  year: number,
  month: number,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffAttendance.tab('reports', orgId, branchId, {
      year,
      month,
    }),
    queryFn: () =>
      staffAttendanceApi.fetchMonthlySummary(branchId ?? '', year, month, orgId),
    enabled: Boolean(orgId) && Boolean(branchId) && Boolean(year) && Boolean(month) && enabled,
    placeholderData: keepPreviousData,
  });
}
