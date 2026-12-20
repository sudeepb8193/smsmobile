import { useMemo, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, usePermission, useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { OFFICIAL_ROLE_SLUGS, hasRole } from '@/lib/permissions';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDropdown } from '@/components/forms';
import { SMSErrorState } from '@/components/feedback';
import { SMSButton, SMSTabs } from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import { ApprovalQueueTab } from '../components/ApprovalQueueTab';
import { BalanceAdjustmentsTab } from '../components/BalanceAdjustmentsTab';
import { BlackoutPeriodsTab } from '../components/BlackoutPeriodsTab';
import { LeaveBalancesTab } from '../components/LeaveBalancesTab';
import { LeaveCalendarTab } from '../components/LeaveCalendarTab';
import { LeaveOverviewTab } from '../components/LeaveOverviewTab';
import { LeaveReportsTab } from '../components/LeaveReportsTab';
import { LeaveRequestsTab } from '../components/LeaveRequestsTab';
import { LeaveTypesPolicyTab } from '../components/LeaveTypesPolicyTab';
import { MyLeaveTab } from '../components/MyLeaveTab';
import { AccrualActionModal } from '../components/modals/AccrualActionModal';
import { AdjustBalanceModal } from '../components/modals/AdjustBalanceModal';
import { ApplyLeaveModal } from '../components/modals/ApplyLeaveModal';
import { BlackoutPeriodModal } from '../components/modals/BlackoutPeriodModal';
import { LeaveTypeModal } from '../components/modals/LeaveTypeModal';
import { ReviewLeaveModal } from '../components/modals/ReviewLeaveModal';
import { useStaffLeave } from '../hooks/useStaffLeave';
import { staffLeaveApi } from '../api/staffLeave.api';
import type {
  BlackoutPeriodRecord,
  LeaveBalanceRecord,
  LeaveBalanceTransaction,
  LeaveCalendarEvent,
  LeaveRequestRecord,
  LeaveTabKey,
  LeaveTypeRecord,
} from '../types';
import { extractArray, extractTotalCount } from '../utils';

export interface StaffLeaveWorkspaceScreenProps {
  initialTab?: LeaveTabKey;
  openApplyOnMount?: boolean;
}

export function StaffLeaveWorkspaceScreen({
  initialTab,
  openApplyOnMount = false,
}: StaffLeaveWorkspaceScreenProps) {
  const router = useRouter();
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const { user } = useAuth();
  const { canAny } = usePermission();

  const isSuperAdmin = hasRole(user, [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN]);
  const isOwner = hasRole(user, [OFFICIAL_ROLE_SLUGS.OWNER]);
  const isBranchManager = hasRole(user, [OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER]);
  const isAccountant =
    hasRole(user, [OFFICIAL_ROLE_SLUGS.ACCOUNTANT]) &&
    !isOwner &&
    !isSuperAdmin;
  const isFrontDesk =
    hasRole(user, [OFFICIAL_ROLE_SLUGS.FRONT_DESK]) &&
    !isBranchManager &&
    !isOwner &&
    !isSuperAdmin;
  const isServiceStaff =
    hasRole(user, [OFFICIAL_ROLE_SLUGS.SERVICE_STAFF, 'STAFF']) &&
    !isBranchManager &&
    !isOwner &&
    !isSuperAdmin &&
    !isAccountant &&
    !isFrontDesk;

  const canApproveLeaves =
    canAny(['staff_leave.approve', 'staff-leave.approve']) ||
    isSuperAdmin ||
    isOwner ||
    isBranchManager;

  const canManageLeaves =
    canAny(['staff_leave.manage', 'staff-leave.manage']) ||
    isSuperAdmin ||
    isOwner ||
    isBranchManager;

  const canExportReports =
    canAny(['staff_leave.export', 'staff-leave.export']) ||
    isSuperAdmin ||
    isOwner ||
    isBranchManager ||
    isAccountant;

  const availableTabs = useMemo(() => {
    if (isServiceStaff) {
      return [
        { key: 'my-leave' as LeaveTabKey, label: 'My Leave & Quotas' },
        { key: 'calendar' as LeaveTabKey, label: 'Team Calendar' },
      ];
    }

    const tabs: { key: LeaveTabKey; label: string }[] = [
      { key: 'overview', label: 'Overview' },
      { key: 'requests', label: 'Leave Requests' },
      { key: 'approvals', label: 'Approval Queue' },
      { key: 'balances', label: 'Leave Balances' },
      { key: 'calendar', label: 'Calendar & Roster' },
      { key: 'my-leave', label: 'My Leave' },
    ];

    if (canManageLeaves) {
      tabs.push({ key: 'policies', label: 'Leave Policies' });
      tabs.push({ key: 'blackout', label: 'Blackout Periods' });
      tabs.push({ key: 'adjustments', label: 'Audit Trail' });
    }

    if (canExportReports || canManageLeaves) {
      tabs.push({ key: 'reports', label: 'Reports & Export' });
    }

    return tabs;
  }, [isServiceStaff, canManageLeaves, canExportReports]);

  const [requestedTab, setRequestedTab] = useState<LeaveTabKey | null>(
    initialTab ?? (isServiceStaff ? 'my-leave' : 'overview'),
  );

  const activeTab = useMemo<LeaveTabKey>(() => {
    if (requestedTab && availableTabs.some((t) => t.key === requestedTab)) {
      return requestedTab;
    }
    return availableTabs[0]?.key ?? 'overview';
  }, [requestedTab, availableTabs]);

  // Filter & Sort states
  const currentYear = new Date().getFullYear();
  const [requestsSearch, setRequestsSearch] = useState('');
  const [requestsStatus, setRequestsStatus] = useState('');
  const [requestsLeaveType, setRequestsLeaveType] = useState('');
  const [requestsSortBy, setRequestsSortBy] = useState('appliedAt');
  const [requestsSortOrder, setRequestsSortOrder] = useState('desc');

  const [balancesSearch, setBalancesSearch] = useState('');
  const [balancesLeaveType, setBalancesLeaveType] = useState('');
  const [balancesYear, setBalancesYear] = useState(currentYear);

  const [approvalsSearch, setApprovalsSearch] = useState('');
  const [approvalsSortBy] = useState('appliedAt');
  const [approvalsSortOrder, setApprovalsSortOrder] = useState('asc');

  const [reportsYear, setReportsYear] = useState(currentYear);
  const [transactionTypeFilter, setTransactionTypeFilter] = useState('');

  // Modals state
  const [applyModalOpen, setApplyModalOpen] = useState(openApplyOnMount);
  const [selectedRequestForReview, setSelectedRequestForReview] =
    useState<LeaveRequestRecord | null>(null);
  const [adjustModalState, setAdjustModalState] = useState<{
    open: boolean;
    staffId?: string;
    leaveTypeId?: string;
  }>({ open: false });
  const [leaveTypeModalState, setLeaveTypeModalState] = useState<{
    open: boolean;
    leaveType: LeaveTypeRecord | null;
  }>({ open: false, leaveType: null });
  const [blackoutModalState, setBlackoutModalState] = useState<{
    open: boolean;
    blackoutPeriod: BlackoutPeriodRecord | null;
  }>({ open: false, blackoutPeriod: null });
  const [accrualModalOpen, setAccrualModalOpen] = useState(false);

  const calendarRange = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      .toISOString()
      .slice(0, 10);
    const end = new Date(now.getFullYear(), now.getMonth() + 2, 0)
      .toISOString()
      .slice(0, 10);
    return { startDate: start, endDate: end };
  }, []);

  const {
    branches,
    selectedBranchId,
    setSelectedBranchId,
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
    createType,
    updateType,
    updateTypeStatus,
    seedDefaults,
    initializeBalances,
    adjustBalance,
    processAccrual,
    processCarryForward,
    applyLeave,
    cancelRequest,
    reviewRequest,
    createBlackout,
    updateBlackout,
    deleteBlackout,
    isSubmitting,
    invalidateLeaveCache,
  } = useStaffLeave({
    activeTab,
    applyModalOpen,
    requestsSearch,
    requestsStatus,
    requestsLeaveType,
    requestsSortBy,
    requestsSortOrder,
    balancesSearch,
    balancesLeaveType,
    balancesYear,
    approvalsSearch,
    approvalsSortBy,
    approvalsSortOrder,
    reportsYear,
    transactionTypeFilter,
    calendarStartDate: calendarRange.startDate,
    calendarEndDate: calendarRange.endDate,
  });

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId) ?? null,
    [branches, selectedBranchId],
  );

  const leaveTypesList = useMemo(
    () => extractArray<LeaveTypeRecord>(leaveTypesQuery.data, ['items', 'data']),
    [leaveTypesQuery.data],
  );

  const blackoutList = useMemo(
    () =>
      extractArray<BlackoutPeriodRecord>(blackoutQuery.data, ['items', 'data']),
    [blackoutQuery.data],
  );

  const myBalancesList = useMemo(
    () =>
      extractArray<LeaveBalanceRecord>(myBalancesQuery.data, [
        'balances',
        'items',
        'data',
      ]),
    [myBalancesQuery.data],
  );

  const myRequestsList = useMemo(
    () => extractArray<LeaveRequestRecord>(myRequestsQuery.data, ['items', 'data']),
    [myRequestsQuery.data],
  );

  const allRequestsList = useMemo(
    () =>
      (requestsQuery.data?.pages ?? []).flatMap((page) =>
        extractArray<LeaveRequestRecord>(page, ['items', 'data']),
      ),
    [requestsQuery.data],
  );
  const requestsTotalCount = extractTotalCount(
    requestsQuery.data?.pages?.[0],
    allRequestsList.length,
  );

  const allBalancesList = useMemo(
    () =>
      (balancesQuery.data?.pages ?? []).flatMap((page) =>
        extractArray<LeaveBalanceRecord>(page, ['items', 'data', 'balances']),
      ),
    [balancesQuery.data],
  );
  const balancesTotalCount = extractTotalCount(
    balancesQuery.data?.pages?.[0],
    allBalancesList.length,
  );

  const pendingApprovalsList = useMemo(
    () =>
      (pendingApprovalsQuery.data?.pages ?? []).flatMap((page) =>
        extractArray<LeaveRequestRecord>(page, ['items', 'data']),
      ),
    [pendingApprovalsQuery.data],
  );
  const approvalsTotalCount = extractTotalCount(
    pendingApprovalsQuery.data?.pages?.[0],
    pendingApprovalsList.length,
  );

  const transactionsList = useMemo(
    () =>
      (transactionsQuery.data?.pages ?? []).flatMap((page) =>
        extractArray<LeaveBalanceTransaction>(page, ['data', 'items']),
      ),
    [transactionsQuery.data],
  );
  const transactionsTotalCount = extractTotalCount(
    transactionsQuery.data?.pages?.[0],
    transactionsList.length,
  );

  const calendarEventsList = useMemo(
    () =>
      extractArray<LeaveCalendarEvent>(calendarQuery.data, [
        'events',
        'leaves',
        'data',
      ]),
    [calendarQuery.data],
  );

  const activeError =
    (activeTab === 'overview'
      ? pendingApprovalsQuery.error ?? requestsQuery.error
      : null) ??
    (activeTab === 'requests' ? requestsQuery.error : null) ??
    (activeTab === 'approvals' ? pendingApprovalsQuery.error : null) ??
    (activeTab === 'balances' ? balancesQuery.error : null) ??
    (activeTab === 'calendar' ? calendarQuery.error : null) ??
    (activeTab === 'policies' ? leaveTypesQuery.error : null) ??
    (activeTab === 'blackout' ? blackoutQuery.error : null) ??
    (activeTab === 'adjustments' ? transactionsQuery.error : null) ??
    (activeTab === 'reports' ? summaryReportQuery.error : null);

  const errorMessage = activeError
    ? isSmsApiError(activeError)
      ? activeError.message
      : 'Unable to load leave data.'
    : null;

  const handleExportCsv = async () => {
    try {
      const csvData = await staffLeaveApi.exportLeaveCsv({
        year: reportsYear,
        branchId: selectedBranchId || undefined,
      });
      const filename = `leave_report_${reportsYear}.csv`;
      await Share.share({
        title: filename,
        message: csvData || `No leave report data for ${reportsYear}`,
      });
      showToast({
        variant: 'success',
        message: 'Leave report exported successfully',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        message: isSmsApiError(err)
          ? err.message
          : 'Failed to export leave report',
      });
    }
  };

  return (
    <RoutePermissionGate
      title="Staff Leave Management"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
          OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
          'STAFF',
        ],
        requiredAnyPermissions: ['staff_leave.view', 'staff-leave.view'],
      }}
    >
      <SMSScreen
        scrollable
        header={
          <AppHeader
            testID="staff-leave-header"
            title={isServiceStaff ? 'My Leave' : 'Staff Leave Management'}
            subtitle={
              activeBranch
                ? `${activeBranch.name} • Policies, balances & approvals`
                : 'Manage leave policies, accruals & approvals'
            }
            onBackPress={() => router.back()}
            rightAction={
              <SMSButton
                testID="leave-header-apply-btn"
                title="Apply"
                variant="secondary"
                size="sm"
                leftIcon={<Plus size={14} color={theme.colors.primary} />}
                onPress={() => setApplyModalOpen(true)}
              />
            }
          />
        }
      >
        <View style={styles.container}>
          <SMSTabs
            testID="leave-workspace-tabs"
            scrollable
            items={availableTabs}
            activeKey={activeTab}
            onChange={setRequestedTab}
          />

          {branches.length > 1 && !isServiceStaff ? (
            <SMSDropdown
              testID="leave-branch-select"
              label="Active Branch"
              options={branches.map((b) => ({
                value: b.id,
                label: `${b.name}${b.code ? ` (${b.code})` : ''}`,
              }))}
              value={selectedBranchId}
              onChange={setSelectedBranchId}
            />
          ) : null}

          {errorMessage ? (
            <SMSErrorState
              title="Unable to Load Leave Data"
              message={errorMessage}
              onRetry={invalidateLeaveCache}
            />
          ) : null}

          {activeTab === 'overview' ? (
            <LeaveOverviewTab
              requestsData={requestsQuery.data?.pages?.[0]}
              approvalsData={pendingApprovalsQuery.data?.pages?.[0]}
              blackoutData={blackoutQuery.data}
              isLoading={
                pendingApprovalsQuery.isLoading || requestsQuery.isLoading
              }
              onOpenApplyModal={() => setApplyModalOpen(true)}
              onNavigateTab={setRequestedTab}
              canApprove={canApproveLeaves}
              canManage={canManageLeaves}
            />
          ) : null}

          {activeTab === 'my-leave' ? (
            <MyLeaveTab
              balances={myBalancesList}
              requests={myRequestsList}
              isLoadingBalances={myBalancesQuery.isLoading}
              isLoadingRequests={myRequestsQuery.isLoading}
              onOpenApplyModal={() => setApplyModalOpen(true)}
              onCancelRequest={cancelRequest}
              isCancelling={isSubmitting}
            />
          ) : null}

          {activeTab === 'requests' ? (
            <LeaveRequestsTab
              requests={allRequestsList}
              totalCount={requestsTotalCount}
              isLoading={requestsQuery.isLoading}
              isFetchingNextPage={requestsQuery.isFetchingNextPage}
              hasNextPage={Boolean(requestsQuery.hasNextPage)}
              onLoadMore={() => void requestsQuery.fetchNextPage()}
              searchTerm={requestsSearch}
              onSearchChange={setRequestsSearch}
              statusFilter={requestsStatus}
              onStatusChange={setRequestsStatus}
              leaveTypeFilter={requestsLeaveType}
              onLeaveTypeChange={setRequestsLeaveType}
              sortBy={requestsSortBy}
              sortOrder={requestsSortOrder}
              onSortChange={(field, order) => {
                setRequestsSortBy(field);
                setRequestsSortOrder(order);
              }}
              leaveTypes={leaveTypesList}
              onOpenApplyModal={() => setApplyModalOpen(true)}
              onReviewRequest={setSelectedRequestForReview}
              onCancelRequest={cancelRequest}
              isCancelling={isSubmitting}
              canApprove={canApproveLeaves}
              canManage={canManageLeaves}
            />
          ) : null}

          {activeTab === 'approvals' ? (
            <ApprovalQueueTab
              pendingRequests={pendingApprovalsList}
              totalCount={approvalsTotalCount}
              isLoading={pendingApprovalsQuery.isLoading}
              isFetchingNextPage={pendingApprovalsQuery.isFetchingNextPage}
              hasNextPage={Boolean(pendingApprovalsQuery.hasNextPage)}
              onLoadMore={() => void pendingApprovalsQuery.fetchNextPage()}
              searchTerm={approvalsSearch}
              onSearchChange={setApprovalsSearch}
              sortBy={approvalsSortBy}
              sortOrder={approvalsSortOrder}
              onSortChange={(_field, order) => setApprovalsSortOrder(order)}
              onReviewRequest={setSelectedRequestForReview}
            />
          ) : null}

          {activeTab === 'balances' ? (
            <LeaveBalancesTab
              balances={allBalancesList}
              totalCount={balancesTotalCount}
              isLoading={balancesQuery.isLoading}
              isFetchingNextPage={balancesQuery.isFetchingNextPage}
              hasNextPage={Boolean(balancesQuery.hasNextPage)}
              onLoadMore={() => void balancesQuery.fetchNextPage()}
              searchTerm={balancesSearch}
              onSearchChange={setBalancesSearch}
              leaveTypeFilter={balancesLeaveType}
              onLeaveTypeChange={setBalancesLeaveType}
              year={balancesYear}
              onYearChange={setBalancesYear}
              leaveTypes={leaveTypesList}
              onOpenAdjustModal={(prefill) =>
                setAdjustModalState({
                  open: true,
                  staffId: prefill?.staffId,
                  leaveTypeId: prefill?.leaveTypeId,
                })
              }
              onOpenAccrualModal={() => setAccrualModalOpen(true)}
              onInitializeBalances={() => {
                const targetStaff = staffList[0];
                if (!targetStaff) return;
                void initializeBalances({
                  staffId: targetStaff.id,
                  balanceYear: balancesYear,
                });
              }}
              isInitializing={isSubmitting}
              canManage={canManageLeaves}
            />
          ) : null}

          {activeTab === 'calendar' ? (
            <LeaveCalendarTab
              calendarEvents={calendarEventsList}
              blackoutPeriods={blackoutList}
              isLoading={calendarQuery.isLoading}
            />
          ) : null}

          {activeTab === 'policies' ? (
            <LeaveTypesPolicyTab
              leaveTypes={leaveTypesList}
              isLoading={leaveTypesQuery.isLoading}
              onOpenCreateModal={() =>
                setLeaveTypeModalState({ open: true, leaveType: null })
              }
              onOpenEditModal={(lt) =>
                setLeaveTypeModalState({ open: true, leaveType: lt })
              }
              onToggleStatus={updateTypeStatus}
              onSeedDefaults={() => seedDefaults()}
              isSeeding={isSubmitting}
              canManage={canManageLeaves}
            />
          ) : null}

          {activeTab === 'blackout' ? (
            <BlackoutPeriodsTab
              blackoutPeriods={blackoutList}
              isLoading={blackoutQuery.isLoading}
              onOpenCreateModal={() =>
                setBlackoutModalState({ open: true, blackoutPeriod: null })
              }
              onOpenEditModal={(bp) =>
                setBlackoutModalState({ open: true, blackoutPeriod: bp })
              }
              onDeleteBlackout={deleteBlackout}
              isDeleting={isSubmitting}
              canManage={canManageLeaves}
            />
          ) : null}

          {activeTab === 'adjustments' ? (
            <BalanceAdjustmentsTab
              transactions={transactionsList}
              totalCount={transactionsTotalCount}
              isLoading={transactionsQuery.isLoading}
              isFetchingNextPage={transactionsQuery.isFetchingNextPage}
              hasNextPage={Boolean(transactionsQuery.hasNextPage)}
              onLoadMore={() => void transactionsQuery.fetchNextPage()}
              transactionTypeFilter={transactionTypeFilter}
              onTransactionTypeChange={setTransactionTypeFilter}
            />
          ) : null}

          {activeTab === 'reports' ? (
            <LeaveReportsTab
              reportData={summaryReportQuery.data}
              isLoading={summaryReportQuery.isLoading}
              year={reportsYear}
              onYearChange={setReportsYear}
              onExportCsv={() => void handleExportCsv()}
              isExporting={isSubmitting}
            />
          ) : null}
        </View>

        <ApplyLeaveModal
          visible={applyModalOpen}
          onClose={() => setApplyModalOpen(false)}
          onSubmit={applyLeave}
          isSubmitting={isSubmitting}
          leaveTypes={leaveTypesList}
          staffList={staffList}
          balances={myBalancesList}
          isManager={canManageLeaves && !isServiceStaff}
          currentStaffId={user?.id ?? ''}
        />

        <ReviewLeaveModal
          visible={Boolean(selectedRequestForReview)}
          onClose={() => setSelectedRequestForReview(null)}
          request={selectedRequestForReview}
          onReview={reviewRequest}
          isSubmitting={isSubmitting}
        />

        <AdjustBalanceModal
          visible={adjustModalState.open}
          onClose={() => setAdjustModalState({ open: false })}
          onSubmit={adjustBalance}
          isSubmitting={isSubmitting}
          staffList={staffList}
          leaveTypes={leaveTypesList}
          defaultStaffId={adjustModalState.staffId}
          defaultLeaveTypeId={adjustModalState.leaveTypeId}
        />

        <LeaveTypeModal
          visible={leaveTypeModalState.open}
          onClose={() =>
            setLeaveTypeModalState({ open: false, leaveType: null })
          }
          onSubmit={(arg) =>
            'id' in arg ? updateType(arg) : createType(arg)
          }
          isSubmitting={isSubmitting}
          leaveType={leaveTypeModalState.leaveType}
        />

        <BlackoutPeriodModal
          visible={blackoutModalState.open}
          onClose={() =>
            setBlackoutModalState({ open: false, blackoutPeriod: null })
          }
          onSubmit={(arg) =>
            'id' in arg ? updateBlackout(arg) : createBlackout(arg)
          }
          isSubmitting={isSubmitting}
          blackoutPeriod={blackoutModalState.blackoutPeriod}
          branches={branches}
          leaveTypes={leaveTypesList}
        />

        <AccrualActionModal
          visible={accrualModalOpen}
          onClose={() => setAccrualModalOpen(false)}
          onProcessAccrual={processAccrual}
          onProcessCarryForward={processCarryForward}
          isSubmitting={isSubmitting}
          branches={branches}
        />
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12, paddingBottom: 24 },
});
