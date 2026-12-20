import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { staffLeaveApi } from './staffLeave.api';
import { extractArray, extractTotalCount } from '../utils';

function getNextPageParam(
  lastPage: unknown,
  currentPage: number,
  pageSize: number,
): number | undefined {
  if (Array.isArray(lastPage)) {
    return lastPage.length >= pageSize ? currentPage + 1 : undefined;
  }
  if (lastPage && typeof lastPage === 'object') {
    const obj = lastPage as {
      page?: number;
      meta?: { page?: number; totalPages?: number; total?: number };
      total?: number;
      count?: number;
    };
    const total = extractTotalCount(obj, 0);
    const totalPages =
      obj.meta?.totalPages ?? Math.max(1, Math.ceil(total / pageSize));
    const page = obj.meta?.page ?? obj.page ?? currentPage;
    if (page < totalPages) return page + 1;
    const rows = extractArray(lastPage);
    if (total === 0 && rows.length >= pageSize) return currentPage + 1;
  }
  return undefined;
}

export function useLeaveTypesQuery(orgId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.staffLeave.types(orgId),
    queryFn: () => staffLeaveApi.fetchLeaveTypes({ limit: 50 }),
    enabled: Boolean(orgId) && enabled,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useLeaveBalancesInfiniteQuery(
  orgId: string | null,
  branchId: string | undefined,
  params: {
    search?: string;
    leaveTypeId?: string;
    year: number;
    sortBy?: string;
    sortOrder?: string;
    limit?: number;
  },
  enabled: boolean,
) {
  const limit = params.limit ?? 15;
  return useInfiniteQuery({
    queryKey: queryKeys.staffLeave.balances(orgId, branchId, {
      ...params,
      limit,
    }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      staffLeaveApi.fetchStaffBalances({
        branchId,
        search: params.search || undefined,
        leaveTypeId: params.leaveTypeId || undefined,
        year: params.year,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        page: pageParam,
        limit,
      }),
    getNextPageParam: (lastPage, allPages) =>
      getNextPageParam(lastPage, allPages.length, limit),
    enabled: Boolean(orgId) && enabled,
  });
}

export function useMyLeaveBalancesQuery(
  orgId: string | null,
  year: number,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffLeave.myBalances(orgId, { year }),
    queryFn: () => staffLeaveApi.fetchMyLeaveBalances({ year }),
    enabled: Boolean(orgId) && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useBalanceTransactionsInfiniteQuery(
  orgId: string | null,
  params: { transactionType?: string; limit?: number },
  enabled: boolean,
) {
  const limit = params.limit ?? 15;
  return useInfiniteQuery({
    queryKey: queryKeys.staffLeave.transactions(orgId, { ...params, limit }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      staffLeaveApi.fetchBalanceTransactions({
        transactionType: params.transactionType || undefined,
        page: pageParam,
        limit,
      }),
    getNextPageParam: (lastPage, allPages) =>
      getNextPageParam(lastPage, allPages.length, limit),
    enabled: Boolean(orgId) && enabled,
  });
}

export function useLeaveRequestsInfiniteQuery(
  orgId: string | null,
  branchId: string | undefined,
  params: {
    search?: string;
    status?: string;
    leaveTypeId?: string;
    sortBy?: string;
    sortOrder?: string;
    limit?: number;
  },
  enabled: boolean,
) {
  const limit = params.limit ?? 15;
  return useInfiniteQuery({
    queryKey: queryKeys.staffLeave.requests(orgId, branchId, {
      ...params,
      limit,
    }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      staffLeaveApi.fetchLeaveRequests({
        branchId,
        search: params.search || undefined,
        status: params.status || undefined,
        leaveTypeId: params.leaveTypeId || undefined,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        page: pageParam,
        limit,
      }),
    getNextPageParam: (lastPage, allPages) =>
      getNextPageParam(lastPage, allPages.length, limit),
    enabled: Boolean(orgId) && enabled,
  });
}

export function useMyLeaveRequestsQuery(
  orgId: string | null,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffLeave.myRequests(orgId, { page: 1, limit: 50 }),
    queryFn: () => staffLeaveApi.fetchMyLeaveRequests({ page: 1, limit: 50 }),
    enabled: Boolean(orgId) && enabled,
    placeholderData: keepPreviousData,
  });
}

export function usePendingApprovalsInfiniteQuery(
  orgId: string | null,
  branchId: string | undefined,
  params: {
    search?: string;
    sortBy?: string;
    sortOrder?: string;
    limit?: number;
  },
  enabled: boolean,
) {
  const limit = params.limit ?? 15;
  return useInfiniteQuery({
    queryKey: queryKeys.staffLeave.approvals(orgId, branchId, {
      ...params,
      limit,
    }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      staffLeaveApi.fetchPendingApprovals({
        branchId,
        search: params.search || undefined,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        page: pageParam,
        limit,
      }),
    getNextPageParam: (lastPage, allPages) =>
      getNextPageParam(lastPage, allPages.length, limit),
    enabled: Boolean(orgId) && enabled,
  });
}

export function useLeaveCalendarQuery(
  orgId: string | null,
  branchId: string | undefined,
  startDate: string,
  endDate: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffLeave.calendar(orgId, branchId, {
      startDate,
      endDate,
    }),
    queryFn: () =>
      staffLeaveApi.fetchLeaveCalendar({
        branchId,
        startDate,
        endDate,
      }),
    enabled:
      Boolean(orgId) && Boolean(startDate) && Boolean(endDate) && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useBlackoutPeriodsQuery(
  orgId: string | null,
  branchId: string | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffLeave.blackout(orgId, branchId, {
      page: 1,
      limit: 50,
    }),
    queryFn: () =>
      staffLeaveApi.fetchBlackoutPeriods({
        branchId,
        page: 1,
        limit: 50,
      }),
    enabled: Boolean(orgId) && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useLeaveSummaryReportQuery(
  orgId: string | null,
  branchId: string | undefined,
  year: number,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.staffLeave.reports(orgId, branchId, { year }),
    queryFn: () =>
      staffLeaveApi.fetchLeaveSummaryReport({
        branchId,
        year,
      }),
    enabled: Boolean(orgId) && enabled,
    placeholderData: keepPreviousData,
  });
}
