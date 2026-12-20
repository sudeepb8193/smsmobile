import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth, useBranch, useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { OFFICIAL_ROLE_SLUGS, hasRole } from '@/lib/permissions';
import { queryKeys } from '@/lib/query/queryKeys';
import { staffApi } from '@/features/staff';
import { staffLeaveApi } from '../api/staffLeave.api';
import {
  useBalanceTransactionsInfiniteQuery,
  useBlackoutPeriodsQuery,
  useLeaveBalancesInfiniteQuery,
  useLeaveCalendarQuery,
  useLeaveRequestsInfiniteQuery,
  useLeaveSummaryReportQuery,
  useLeaveTypesQuery,
  useMyLeaveBalancesQuery,
  useMyLeaveRequestsQuery,
  usePendingApprovalsInfiniteQuery,
} from '../api/staffLeave.queries';
import type {
  AdjustBalancePayload,
  ApplyLeavePayload,
  InitializeBalancesPayload,
  LeaveStaffRef,
  LeaveTabKey,
  ProcessAccrualPayload,
  ProcessCarryForwardPayload,
  ReviewLeavePayload,
  SaveBlackoutPayload,
  SaveLeaveTypePayload,
} from '../types';

export interface UseStaffLeaveOptions {
  activeTab: LeaveTabKey;
  applyModalOpen?: boolean;
  requestsSearch?: string;
  requestsStatus?: string;
  requestsLeaveType?: string;
  requestsSortBy?: string;
  requestsSortOrder?: string;
  balancesSearch?: string;
  balancesLeaveType?: string;
  balancesYear?: number;
  balancesSortBy?: string;
  balancesSortOrder?: string;
  approvalsSearch?: string;
  approvalsSortBy?: string;
  approvalsSortOrder?: string;
  reportsYear?: number;
  transactionTypeFilter?: string;
  calendarStartDate: string;
  calendarEndDate: string;
}

export function useStaffLeave(options: UseStaffLeaveOptions) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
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

  const currentYear = new Date().getFullYear();
  const balancesYear = options.balancesYear ?? currentYear;
  const reportsYear = options.reportsYear ?? currentYear;

  const invalidateEntities = useCallback(
    (entities: string[]) => {
      for (const entity of entities) {
        void queryClient.invalidateQueries({
          queryKey: ['staffLeave', entity],
        });
      }
    },
    [queryClient],
  );

  const invalidateLeaveCache = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.staffLeave.all });
  }, [queryClient]);

  const leaveTypesQuery = useLeaveTypesQuery(
    effectiveOrgId,
    options.activeTab === 'policies' ||
      options.activeTab === 'overview' ||
      options.activeTab === 'my-leave' ||
      options.activeTab === 'requests' ||
      options.activeTab === 'balances' ||
      options.activeTab === 'blackout' ||
      Boolean(options.applyModalOpen),
  );

  const balancesQuery = useLeaveBalancesInfiniteQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    {
      search: options.balancesSearch,
      leaveTypeId: options.balancesLeaveType,
      year: balancesYear,
      sortBy: options.balancesSortBy ?? 'staffName',
      sortOrder: options.balancesSortOrder ?? 'asc',
      limit: 15,
    },
    options.activeTab === 'balances' || options.activeTab === 'overview',
  );

  const myBalancesQuery = useMyLeaveBalancesQuery(
    effectiveOrgId,
    balancesYear,
    options.activeTab === 'my-leave' ||
      options.activeTab === 'overview' ||
      Boolean(options.applyModalOpen),
  );

  const transactionsQuery = useBalanceTransactionsInfiniteQuery(
    effectiveOrgId,
    {
      transactionType: options.transactionTypeFilter,
      limit: 15,
    },
    options.activeTab === 'adjustments',
  );

  const requestsQuery = useLeaveRequestsInfiniteQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    {
      search: options.requestsSearch,
      status: options.requestsStatus,
      leaveTypeId: options.requestsLeaveType,
      sortBy: options.requestsSortBy ?? 'appliedAt',
      sortOrder: options.requestsSortOrder ?? 'desc',
      limit: 15,
    },
    options.activeTab === 'requests' || options.activeTab === 'overview',
  );

  const myRequestsQuery = useMyLeaveRequestsQuery(
    effectiveOrgId,
    options.activeTab === 'my-leave',
  );

  const pendingApprovalsQuery = usePendingApprovalsInfiniteQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    {
      search: options.approvalsSearch,
      sortBy: options.approvalsSortBy ?? 'appliedAt',
      sortOrder: options.approvalsSortOrder ?? 'asc',
      limit: 15,
    },
    options.activeTab === 'approvals' || options.activeTab === 'overview',
  );

  const calendarQuery = useLeaveCalendarQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    options.calendarStartDate,
    options.calendarEndDate,
    options.activeTab === 'calendar',
  );

  const blackoutQuery = useBlackoutPeriodsQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    options.activeTab === 'blackout' ||
      options.activeTab === 'calendar' ||
      options.activeTab === 'overview',
  );

  const summaryReportQuery = useLeaveSummaryReportQuery(
    effectiveOrgId,
    selectedBranchId || undefined,
    reportsYear,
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
    enabled: Boolean(effectiveOrgId),
    staleTime: 5 * 60_000,
  });

  const staffList = useMemo<LeaveStaffRef[]>(() => {
    const items = staffQuery.data?.items ?? [];
    return items.map((s) => ({
      id: s.id,
      fullName: s.fullName,
      employeeCode: s.employeeCode,
      profilePhotoUrl: s.profilePhotoUrl,
      homeBranchId: s.homeBranchId,
      homeBranch: s.homeBranch
        ? { id: s.homeBranch.id, name: s.homeBranch.name, code: s.homeBranch.code }
        : null,
    }));
  }, [staffQuery.data]);

  const errorMessage = (err: unknown, fallback: string) =>
    isSmsApiError(err) ? err.message : err instanceof Error ? err.message : fallback;

  const createTypeMutation = useMutation({
    mutationFn: (payload: SaveLeaveTypePayload) =>
      staffLeaveApi.createLeaveType(payload),
    onSuccess: () => {
      showToast({ variant: 'success', message: 'Leave type created successfully' });
      invalidateEntities(['types']);
    },
    onError: (err) => {
      showToast({ variant: 'error', message: errorMessage(err, 'Failed to create leave type') });
    },
  });

  const updateTypeMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<SaveLeaveTypePayload> }) =>
      staffLeaveApi.updateLeaveType(id, payload),
    onSuccess: () => {
      showToast({ variant: 'success', message: 'Leave type updated successfully' });
      invalidateEntities(['types']);
    },
    onError: (err) => {
      showToast({ variant: 'error', message: errorMessage(err, 'Failed to update leave type') });
    },
  });

  const updateTypeStatusMutation = useMutation({
    mutationFn: ({ id, isActive, status }: { id: string; isActive?: boolean; status?: string }) =>
      staffLeaveApi.updateLeaveTypeStatus(
        id,
        status !== undefined ? status : Boolean(isActive),
      ),
    onSuccess: () => {
      showToast({ variant: 'success', message: 'Leave type status updated' });
      invalidateEntities(['types']);
    },
    onError: (err) => {
      showToast({ variant: 'error', message: errorMessage(err, 'Failed to update leave type status') });
    },
  });

  const seedDefaultsMutation = useMutation({
    mutationFn: () => staffLeaveApi.seedDefaultLeaveTypes(),
    onSuccess: (data) => {
      showToast({
        variant: 'success',
        message: data?.message || 'Standard salon leave types initialized',
      });
      invalidateEntities(['types']);
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: errorMessage(err, 'Failed to initialize default leave types'),
      });
    },
  });

  const initializeBalancesMutation = useMutation({
    mutationFn: (payload: InitializeBalancesPayload) =>
      staffLeaveApi.initializeStaffBalances(payload),
    onSuccess: (data) => {
      showToast({
        variant: 'success',
        message: data?.message || 'Staff leave balances initialized',
      });
      invalidateEntities(['balances', 'myBalances', 'transactions', 'reports']);
    },
    onError: (err) => {
      showToast({ variant: 'error', message: errorMessage(err, 'Failed to initialize balances') });
    },
  });

  const adjustBalanceMutation = useMutation({
    mutationFn: (payload: AdjustBalancePayload) =>
      staffLeaveApi.adjustStaffBalance(payload),
    onSuccess: (data) => {
      showToast({ variant: 'success', message: data?.message || 'Balance adjusted successfully' });
      invalidateEntities(['balances', 'myBalances', 'transactions', 'reports']);
    },
    onError: (err) => {
      showToast({ variant: 'error', message: errorMessage(err, 'Failed to adjust leave balance') });
    },
  });

  const processAccrualMutation = useMutation({
    mutationFn: (payload: ProcessAccrualPayload) =>
      staffLeaveApi.processMonthlyAccrual(payload),
    onSuccess: (data) => {
      showToast({
        variant: 'success',
        message: data?.message || 'Monthly accrual processed successfully',
      });
      invalidateEntities(['balances', 'myBalances', 'transactions', 'reports']);
    },
    onError: (err) => {
      showToast({ variant: 'error', message: errorMessage(err, 'Failed to process monthly accrual') });
    },
  });

  const processCarryForwardMutation = useMutation({
    mutationFn: (payload: ProcessCarryForwardPayload) =>
      staffLeaveApi.processCarryForward(payload),
    onSuccess: (data) => {
      showToast({
        variant: 'success',
        message: data?.message || 'Year-end carry forward processed successfully',
      });
      invalidateEntities(['balances', 'myBalances', 'transactions', 'reports']);
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: errorMessage(err, 'Failed to process year-end carry forward'),
      });
    },
  });

  const applyLeaveMutation = useMutation({
    mutationFn: (payload: ApplyLeavePayload) =>
      staffLeaveApi.applyForLeave(payload),
    onSuccess: (data) => {
      showToast({
        variant: 'success',
        message: data?.message || 'Leave request submitted successfully',
      });
      invalidateEntities([
        'requests',
        'myRequests',
        'approvals',
        'balances',
        'myBalances',
        'calendar',
        'reports',
      ]);
    },
    onError: (err) => {
      showToast({ variant: 'error', message: errorMessage(err, 'Failed to submit leave request') });
    },
  });

  const cancelRequestMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      staffLeaveApi.cancelLeaveRequest(id, reason ?? ''),
    onSuccess: (data) => {
      showToast({
        variant: 'success',
        message: data?.message || 'Leave request cancelled successfully',
      });
      invalidateEntities([
        'requests',
        'myRequests',
        'approvals',
        'balances',
        'myBalances',
        'calendar',
        'reports',
      ]);
    },
    onError: (err) => {
      showToast({ variant: 'error', message: errorMessage(err, 'Failed to cancel leave request') });
    },
  });

  const reviewRequestMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReviewLeavePayload }) =>
      staffLeaveApi.reviewLeaveRequest(id, payload),
    onSuccess: (data) => {
      showToast({
        variant: 'success',
        message: data?.message || 'Leave request reviewed successfully',
      });
      invalidateEntities([
        'requests',
        'myRequests',
        'approvals',
        'balances',
        'myBalances',
        'calendar',
        'reports',
      ]);
    },
    onError: (err) => {
      showToast({ variant: 'error', message: errorMessage(err, 'Failed to review leave request') });
    },
  });

  const createBlackoutMutation = useMutation({
    mutationFn: (payload: SaveBlackoutPayload) =>
      staffLeaveApi.createBlackoutPeriod(payload),
    onSuccess: () => {
      showToast({ variant: 'success', message: 'Blackout period created successfully' });
      invalidateEntities(['blackout', 'calendar']);
    },
    onError: (err) => {
      showToast({ variant: 'error', message: errorMessage(err, 'Failed to create blackout period') });
    },
  });

  const updateBlackoutMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<SaveBlackoutPayload> }) =>
      staffLeaveApi.updateBlackoutPeriod(id, payload),
    onSuccess: () => {
      showToast({ variant: 'success', message: 'Blackout period updated successfully' });
      invalidateEntities(['blackout', 'calendar']);
    },
    onError: (err) => {
      showToast({ variant: 'error', message: errorMessage(err, 'Failed to update blackout period') });
    },
  });

  const deleteBlackoutMutation = useMutation({
    mutationFn: (id: string) => staffLeaveApi.deleteBlackoutPeriod(id),
    onSuccess: () => {
      showToast({ variant: 'success', message: 'Blackout period deleted successfully' });
      invalidateEntities(['blackout', 'calendar']);
    },
    onError: (err) => {
      showToast({ variant: 'error', message: errorMessage(err, 'Failed to delete blackout period') });
    },
  });

  const isSubmitting =
    applyLeaveMutation.isPending ||
    cancelRequestMutation.isPending ||
    reviewRequestMutation.isPending ||
    adjustBalanceMutation.isPending ||
    createTypeMutation.isPending ||
    updateTypeMutation.isPending ||
    seedDefaultsMutation.isPending ||
    initializeBalancesMutation.isPending ||
    processAccrualMutation.isPending ||
    processCarryForwardMutation.isPending ||
    createBlackoutMutation.isPending ||
    updateBlackoutMutation.isPending ||
    deleteBlackoutMutation.isPending;

  return {
    effectiveOrgId,
    branches,
    selectedBranchId,
    setSelectedBranchId: setBranchOverrideId,
    staffList,
    leaveTypesQuery,
    balancesQuery,
    myBalancesQuery,
    transactionsQuery,
    requestsQuery,
    myRequestsQuery,
    pendingApprovalsQuery,
    calendarQuery,
    blackoutQuery,
    summaryReportQuery,
    createType: createTypeMutation.mutateAsync,
    updateType: updateTypeMutation.mutateAsync,
    updateTypeStatus: updateTypeStatusMutation.mutateAsync,
    seedDefaults: seedDefaultsMutation.mutateAsync,
    initializeBalances: initializeBalancesMutation.mutateAsync,
    adjustBalance: adjustBalanceMutation.mutateAsync,
    processAccrual: processAccrualMutation.mutateAsync,
    processCarryForward: processCarryForwardMutation.mutateAsync,
    applyLeave: applyLeaveMutation.mutateAsync,
    cancelRequest: cancelRequestMutation.mutateAsync,
    reviewRequest: reviewRequestMutation.mutateAsync,
    createBlackout: createBlackoutMutation.mutateAsync,
    updateBlackout: updateBlackoutMutation.mutateAsync,
    deleteBlackout: deleteBlackoutMutation.mutateAsync,
    isSubmitting,
    invalidateLeaveCache,
  };
}
