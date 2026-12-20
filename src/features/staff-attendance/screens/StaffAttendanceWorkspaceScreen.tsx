import { useMemo, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, QrCode, RefreshCw } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, usePermission, useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { OFFICIAL_ROLE_SLUGS, hasRole } from '@/lib/permissions';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDropdown } from '@/components/forms';
import { SMSErrorState } from '@/components/feedback';
import { SMSButton, SMSIconButton, SMSTabs } from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import { AttendanceKioskTab } from '../components/AttendanceKioskTab';
import { AttendanceOverviewTab } from '../components/AttendanceOverviewTab';
import { AttendanceSettingsTab } from '../components/AttendanceSettingsTab';
import { DailyAttendanceTab } from '../components/DailyAttendanceTab';
import { MonthlyReportsTab } from '../components/MonthlyReportsTab';
import { MyAttendanceTab } from '../components/MyAttendanceTab';
import { PayPeriodApprovalTab } from '../components/PayPeriodApprovalTab';
import { PendingCorrectionsTab } from '../components/PendingCorrectionsTab';
import { CorrectionRequestModal } from '../components/modals/CorrectionRequestModal';
import { ManualEntryModal } from '../components/modals/ManualEntryModal';
import { PeriodApprovalModal } from '../components/modals/PeriodApprovalModal';
import { ReopenPeriodModal } from '../components/modals/ReopenPeriodModal';
import { ReviewCorrectionModal } from '../components/modals/ReviewCorrectionModal';
import {
  getDefaultAttendanceDates,
  useStaffAttendance,
} from '../hooks/useStaffAttendance';
import { staffAttendanceApi } from '../api/staffAttendance.api';
import type {
  AttendanceCorrectionRecord,
  AttendanceTabKey,
  CorrectionModalTarget,
  PeriodReviewRow,
} from '../types';

export interface StaffAttendanceWorkspaceScreenProps {
  initialTab?: AttendanceTabKey;
}

export function StaffAttendanceWorkspaceScreen({
  initialTab,
}: StaffAttendanceWorkspaceScreenProps) {
  const router = useRouter();
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const { user } = useAuth();
  const { canAny } = usePermission();

  const defaults = useMemo(() => getDefaultAttendanceDates(), []);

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

  const canView = canAny(['staff_attendance.view', 'staff-attendance.view']);
  const canCreate = canAny(['staff_attendance.create', 'staff-attendance.create']);
  const canUpdate = canAny(['staff_attendance.update', 'staff-attendance.update']);
  const canApprove = canAny([
    'staff_attendance.approve',
    'staff-attendance.approve',
  ]);
  const canReject = canAny([
    'staff_attendance.reject',
    'staff-attendance.reject',
    'staff_attendance.approve',
    'staff-attendance.approve',
  ]);
  const canManage = canAny(['staff_attendance.manage', 'staff-attendance.manage']);
  const canExport = canAny(['staff_attendance.export', 'staff-attendance.export']);

  const availableTabs = useMemo(() => {
    const tabs: { key: AttendanceTabKey; label: string }[] = [];

    if (isServiceStaff) {
      tabs.push({ key: 'my-attendance', label: 'My Attendance' });
      return tabs;
    }

    if (isFrontDesk) {
      tabs.push({ key: 'daily', label: 'Daily Attendance' });
      tabs.push({ key: 'kiosk', label: 'Attendance Kiosk' });
      return tabs;
    }

    if (isAccountant) {
      tabs.push({ key: 'overview', label: 'Overview' });
      tabs.push({ key: 'approvals', label: 'Pay Period Review' });
      tabs.push({ key: 'reports', label: 'Monthly Reports' });
      return tabs;
    }

    tabs.push({ key: 'overview', label: 'Overview' });

    if (canView) {
      tabs.push({ key: 'daily', label: 'Daily Attendance' });
    }

    if (!isOwner && !isSuperAdmin) {
      tabs.push({ key: 'my-attendance', label: 'My Attendance' });
    }

    tabs.push({ key: 'kiosk', label: 'Attendance Kiosk' });

    if (canApprove || isBranchManager || isOwner || isSuperAdmin) {
      tabs.push({ key: 'corrections', label: 'Pending Corrections' });
      tabs.push({ key: 'approvals', label: 'Pay Period Review' });
    }

    tabs.push({ key: 'reports', label: 'Monthly Reports' });

    if (canManage || isOwner || isSuperAdmin) {
      tabs.push({ key: 'settings', label: 'Attendance Policy' });
    }

    return tabs;
  }, [
    isServiceStaff,
    isFrontDesk,
    isAccountant,
    isOwner,
    isSuperAdmin,
    isBranchManager,
    canView,
    canApprove,
    canManage,
  ]);

  const [requestedTab, setRequestedTab] = useState<AttendanceTabKey | null>(
    initialTab ?? null,
  );

  const activeTab = useMemo<AttendanceTabKey>(() => {
    if (requestedTab && availableTabs.some((t) => t.key === requestedTab)) {
      return requestedTab;
    }
    return availableTabs[0]?.key ?? 'overview';
  }, [requestedTab, availableTabs]);

  const [selectedDate, setSelectedDate] = useState<string>(defaults.today);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [periodStart, setPeriodStart] = useState<string>(defaults.monthStart);
  const [periodEnd, setPeriodEnd] = useState<string>(defaults.today);
  const [reportYear, setReportYear] = useState<number>(defaults.year);
  const [reportMonth, setReportMonth] = useState<number>(defaults.month);

  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [correctionModalData, setCorrectionModalData] =
    useState<CorrectionModalTarget | null>(null);
  const [reviewModalData, setReviewModalData] =
    useState<AttendanceCorrectionRecord | null>(null);
  const [approvalModalData, setApprovalModalData] =
    useState<PeriodReviewRow | null>(null);
  const [reopenModalData, setReopenModalData] =
    useState<PeriodReviewRow | null>(null);
  const [isRecalculating, setIsRecalculating] = useState(false);

  const loadStaffList =
    isOwner || isSuperAdmin || isBranchManager || isFrontDesk;

  const {
    effectiveOrgId,
    branches,
    selectedBranchId,
    setSelectedBranchId,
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
  } = useStaffAttendance({
    activeTab,
    selectedDate,
    statusFilter,
    searchQuery,
    periodStart,
    periodEnd,
    reportYear,
    reportMonth,
    loadStaffList,
  });

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId) ?? null,
    [branches, selectedBranchId],
  );

  const dailyRows = useMemo(
    () => (dailyQuery.data?.pages ?? []).flatMap((page) => page.data ?? []),
    [dailyQuery.data],
  );
  const dailyTotal = dailyQuery.data?.pages?.[0]?.total ?? dailyRows.length;

  const correctionRows = useMemo(
    () =>
      (correctionsQuery.data?.pages ?? []).flatMap((page) => page.data ?? []),
    [correctionsQuery.data],
  );
  const correctionsTotal =
    correctionsQuery.data?.pages?.[0]?.total ?? correctionRows.length;

  const myHistoryRows = useMemo(() => {
    const pages = myAttendanceQuery.data?.pages ?? [];
    return pages.flatMap((page) =>
      Array.isArray(page.history) ? page.history : page.history?.data ?? [],
    );
  }, [myAttendanceQuery.data]);
  const myAttendanceFirstPage = myAttendanceQuery.data?.pages?.[0] ?? null;

  const handleRecalculate = async () => {
    if (!selectedBranchId) return;
    setIsRecalculating(true);
    try {
      await staffAttendanceApi.recalculateMonthlySummary(
        selectedBranchId,
        reportYear,
        reportMonth,
        effectiveOrgId,
      );
      showToast({
        variant: 'success',
        message: 'Monthly attendance summary recalculated from daily punches.',
      });
      invalidateAttendance();
    } catch (err) {
      const message = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Recalculation failed.';
      showToast({ variant: 'error', message });
    } finally {
      setIsRecalculating(false);
    }
  };

  const handleExportCsv = async () => {
    if (!selectedBranchId) return;
    try {
      const csv = await staffAttendanceApi.exportMonthlySummaryCsv(
        selectedBranchId,
        reportYear,
        reportMonth,
        effectiveOrgId,
      );
      const filename = `attendance-summary-${reportYear}-${String(reportMonth).padStart(2, '0')}.csv`;
      await Share.share({
        title: filename,
        message: csv || `No attendance summary rows for ${filename}`,
      });
      showToast({
        variant: 'success',
        message: 'Attendance report exported to CSV.',
      });
    } catch (err) {
      const message = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Failed to export report.';
      showToast({ variant: 'error', message });
    }
  };

  const handleBulkApproveClean = async () => {
    if (!selectedBranchId) return;
    try {
      const res = await staffAttendanceApi.approveAllClean(
        selectedBranchId,
        periodStart,
        periodEnd,
        effectiveOrgId,
      );
      showToast({
        variant: 'success',
        message: res?.message || 'Clean records approved.',
      });
      invalidateAttendance();
    } catch (err) {
      const message = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Bulk approval failed.';
      showToast({ variant: 'error', message });
    }
  };

  return (
    <RoutePermissionGate
      title="Staff Attendance"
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
        requiredAnyPermissions: [
          'staff_attendance.view',
          'staff-attendance.view',
        ],
      }}
    >
      <SMSScreen
        scrollable
        header={
          <AppHeader
            testID="staff-attendance-header"
            title={isServiceStaff ? 'My Attendance' : 'Staff Attendance'}
            subtitle={
              activeBranch
                ? `${activeBranch.name} • Punches, corrections & payroll locks`
                : 'Track punches, corrections & payroll approvals'
            }
            onBackPress={() => router.back()}
            rightAction={
              <View style={styles.headerActions}>
                {!isServiceStaff && !isAccountant ? (
                  <SMSIconButton
                    testID="attendance-open-kiosk-route-btn"
                    accessibilityLabel="Open standalone kiosk terminal"
                    variant="ghost"
                    onPress={() =>
                      router.push('/(staff)/attendance/kiosk' as never)
                    }
                    icon={<QrCode size={18} color="#FFFFFF" />}
                  />
                ) : null}
                {canCreate && !isServiceStaff && !isAccountant ? (
                  <SMSButton
                    testID="attendance-header-manual-btn"
                    title="Punch"
                    variant="secondary"
                    size="sm"
                    leftIcon={<Plus size={14} color={theme.colors.primary} />}
                    onPress={() => setManualModalOpen(true)}
                  />
                ) : (
                  <SMSIconButton
                    testID="attendance-refresh-btn"
                    accessibilityLabel="Refresh attendance data"
                    variant="ghost"
                    onPress={invalidateAttendance}
                    icon={<RefreshCw size={18} color="#FFFFFF" />}
                  />
                )}
              </View>
            }
          />
        }
      >
        <View style={styles.container}>
          {availableTabs.length > 1 ? (
            <SMSTabs
              testID="attendance-workspace-tabs"
              scrollable
              items={availableTabs}
              activeKey={activeTab}
              onChange={(key) => setRequestedTab(key)}
            />
          ) : null}

          {branches.length > 1 && !isServiceStaff ? (
            <SMSDropdown
              testID="attendance-branch-select"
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
              title="Unable to Load Attendance"
              message={errorMessage}
              onRetry={invalidateAttendance}
            />
          ) : null}

          {activeTab === 'overview' ? (
            <AttendanceOverviewTab
              overviewData={overviewQuery.data}
              currentlyInData={currentlyCheckedInQuery.data}
              isLoading={overviewQuery.isLoading}
              onNavigateTab={(tab) => setRequestedTab(tab)}
              onOpenManualEntry={() => setManualModalOpen(true)}
              canCreate={canCreate}
            />
          ) : null}

          {activeTab === 'daily' ? (
            <DailyAttendanceTab
              rows={dailyRows}
              totalCount={dailyTotal}
              isLoading={dailyQuery.isLoading}
              isFetchingNextPage={dailyQuery.isFetchingNextPage}
              hasNextPage={Boolean(dailyQuery.hasNextPage)}
              onLoadMore={() => void dailyQuery.fetchNextPage()}
              selectedDate={selectedDate}
              onDateChange={setSelectedDate}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onOpenManualEntry={() => setManualModalOpen(true)}
              onRequestCorrection={(target) => setCorrectionModalData(target)}
              canCreate={canCreate}
              canUpdate={canUpdate}
            />
          ) : null}

          {activeTab === 'my-attendance' ? (
            <MyAttendanceTab
              data={myAttendanceFirstPage}
              historyRows={myHistoryRows}
              myCorrections={myCorrectionsQuery.data?.data ?? []}
              isLoading={myAttendanceQuery.isLoading}
              isFetchingNextPage={myAttendanceQuery.isFetchingNextPage}
              hasNextPage={Boolean(myAttendanceQuery.hasNextPage)}
              onLoadMore={() => void myAttendanceQuery.fetchNextPage()}
              error={myAttendanceQuery.error}
              onRefresh={invalidateAttendance}
              onRequestCorrection={(target) => setCorrectionModalData(target)}
              branchId={selectedBranchId}
              organizationId={effectiveOrgId}
            />
          ) : null}

          {activeTab === 'kiosk' ? (
            <AttendanceKioskTab
              branchId={selectedBranchId}
              branchName={activeBranch?.name ?? 'Branch Terminal'}
              currentlyInData={currentlyCheckedInQuery.data}
              onPunchSuccess={invalidateAttendance}
            />
          ) : null}

          {activeTab === 'corrections' ? (
            <PendingCorrectionsTab
              items={correctionRows}
              totalCount={correctionsTotal}
              isLoading={correctionsQuery.isLoading}
              isFetchingNextPage={correctionsQuery.isFetchingNextPage}
              hasNextPage={Boolean(correctionsQuery.hasNextPage)}
              onLoadMore={() => void correctionsQuery.fetchNextPage()}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onReviewCorrection={(corr) => setReviewModalData(corr)}
              canApprove={canApprove}
            />
          ) : null}

          {activeTab === 'approvals' ? (
            <PayPeriodApprovalTab
              data={periodReviewQuery.data}
              isLoading={periodReviewQuery.isLoading}
              periodStart={periodStart}
              periodEnd={periodEnd}
              onPeriodStartChange={setPeriodStart}
              onPeriodEndChange={setPeriodEnd}
              onApproveStaff={(staff) => setApprovalModalData(staff)}
              onBulkApproveClean={() => void handleBulkApproveClean()}
              onReopenStaff={(staff) => setReopenModalData(staff)}
              canApprove={canApprove}
              canReject={canReject}
            />
          ) : null}

          {activeTab === 'reports' ? (
            <MonthlyReportsTab
              data={monthlySummaryQuery.data}
              isLoading={monthlySummaryQuery.isLoading}
              selectedYear={reportYear}
              selectedMonth={reportMonth}
              onYearChange={setReportYear}
              onMonthChange={setReportMonth}
              onRecalculate={() => void handleRecalculate()}
              onExportCsv={() => void handleExportCsv()}
              isRecalculating={isRecalculating}
              canManage={canManage}
              canExport={canExport}
            />
          ) : null}

          {activeTab === 'settings' ? (
            <AttendanceSettingsTab
              policyData={policyQuery.data}
              isLoading={policyQuery.isLoading}
              branchId={selectedBranchId}
              organizationId={effectiveOrgId}
              onRefresh={invalidateAttendance}
              canManage={canManage}
            />
          ) : null}
        </View>

        <ManualEntryModal
          visible={manualModalOpen}
          onClose={() => setManualModalOpen(false)}
          onSuccess={invalidateAttendance}
          staffList={staffList}
          branchId={selectedBranchId}
          organizationId={effectiveOrgId}
        />

        <CorrectionRequestModal
          visible={Boolean(correctionModalData)}
          onClose={() => setCorrectionModalData(null)}
          onSuccess={invalidateAttendance}
          prefilledDate={
            correctionModalData?.prefilledDate ??
            correctionModalData?.attendanceDate
          }
          prefilledAttendanceId={correctionModalData?.attendanceId}
          staffId={correctionModalData?.staffId}
          organizationId={effectiveOrgId}
        />

        <ReviewCorrectionModal
          visible={Boolean(reviewModalData)}
          onClose={() => setReviewModalData(null)}
          onSuccess={invalidateAttendance}
          correction={reviewModalData}
          organizationId={effectiveOrgId}
        />

        <PeriodApprovalModal
          visible={Boolean(approvalModalData)}
          onClose={() => setApprovalModalData(null)}
          onSuccess={invalidateAttendance}
          staff={approvalModalData}
          periodStart={periodStart}
          periodEnd={periodEnd}
          branchId={selectedBranchId}
          organizationId={effectiveOrgId}
        />

        <ReopenPeriodModal
          visible={Boolean(reopenModalData)}
          onClose={() => setReopenModalData(null)}
          onSuccess={invalidateAttendance}
          staff={reopenModalData}
          organizationId={effectiveOrgId}
        />
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  container: { gap: 12, paddingBottom: 24 },
});
