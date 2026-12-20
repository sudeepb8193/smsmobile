import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, RefreshCw } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission, useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDropdown } from '@/components/forms';
import { SMSErrorState } from '@/components/feedback';
import { SMSButton, SMSIconButton, SMSTabs } from '@/components/ui';
import { staffSchedulingApi } from '../api/staffScheduling.api';
import { useStaffScheduling } from '../hooks/useStaffScheduling';
import { SchedulingOverviewTab } from '../components/SchedulingOverviewTab';
import { ShiftTemplatesTab } from '../components/ShiftTemplatesTab';
import { WeeklyScheduleBuilderTab } from '../components/WeeklyScheduleBuilderTab';
import { AvailabilityPreferencesTab } from '../components/AvailabilityPreferencesTab';
import { ScheduleOverridesTab } from '../components/ScheduleOverridesTab';
import { BlockedTimeTab } from '../components/BlockedTimeTab';
import { ShiftTemplateModal } from '../components/modals/ShiftTemplateModal';
import { PreferenceModal } from '../components/modals/PreferenceModal';
import { ScheduleOverrideModal } from '../components/modals/ScheduleOverrideModal';
import { BlockedTimeModal } from '../components/modals/BlockedTimeModal';
import { CopyScheduleModal } from '../components/modals/CopyScheduleModal';
import type {
  BulkCreateBlockedTimePayload,
  CopyWeeklySchedulePayload,
  CreateAvailabilityPreferencePayload,
  CreateBlockedTimePayload,
  CreateScheduleOverridePayload,
  CreateShiftSwapPayload,
  CreateShiftTemplatePayload,
  ReviewOverridePayload,
  SaveWeeklySchedulePayload,
  SchedulingTabKey,
  UpdateAvailabilityPreferencePayload,
  UpdateShiftTemplatePayload,
} from '../types';

const TAB_CONFIG: Record<
  SchedulingTabKey,
  { title: string; subtitle: string; actionLabel: string | null }
> = {
  overview: {
    title: 'Staff Scheduling',
    subtitle: 'Manage shifts & availability',
    actionLabel: null,
  },
  templates: {
    title: 'Shift Templates',
    subtitle: 'Reusable shift templates',
    actionLabel: 'New',
  },
  weekly: {
    title: 'Team Schedule',
    subtitle: 'Weekly staff roster',
    actionLabel: null,
  },
  preferences: {
    title: 'Availability Preferences',
    subtitle: 'Preferred & unavailable slots',
    actionLabel: 'Add',
  },
  overrides: {
    title: 'Schedule Overrides',
    subtitle: 'Shift exceptions & swaps',
    actionLabel: 'New',
  },
  blocked: {
    title: 'Block Time',
    subtitle: 'Non-bookable time blocks',
    actionLabel: 'Block',
  },
};

const WORKSPACE_TABS: { key: SchedulingTabKey; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'templates', label: 'Shift Templates' },
  { key: 'weekly', label: 'Team Schedule' },
  { key: 'preferences', label: 'Availability Preferences' },
  { key: 'overrides', label: 'Overrides' },
  { key: 'blocked', label: 'Block Time' },
];

export interface StaffSchedulingWorkspaceScreenProps {
  initialTab?: string;
}

export function StaffSchedulingWorkspaceScreen({
  initialTab,
}: StaffSchedulingWorkspaceScreenProps) {
  const router = useRouter();
  const theme = useSmsTheme();
  const { showToast } = useToast();

  const [currentTab, setCurrentTab] = useState<SchedulingTabKey>(() => {
    const candidate = (initialTab ?? 'overview') as SchedulingTabKey;
    return WORKSPACE_TABS.some((t) => t.key === candidate)
      ? candidate
      : 'overview';
  });

  const {
    effectiveOrgId,
    branches,
    selectedBranchId,
    setSelectedBranchId,
    selectedWeekStartDate,
    setSelectedWeekStartDate,
    staffList,
    loading,
    error,
    overview,
    templates,
    teamSchedule,
    preferences,
    overrides,
    blockedTimes,
    loadOverview,
    loadTemplates,
    loadTeamSchedule,
    loadPreferences,
    loadOverrides,
    loadBlockedTimes,
    refetchStaffMembers,
    invalidateSchedulingCache,
  } = useStaffScheduling(currentTab);

  const { can } = usePermission(selectedBranchId || null);
  const canCreate = can('staff_schedule.create');

  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [preferenceModalOpen, setPreferenceModalOpen] = useState(false);
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const activeBranch =
    branches.find((b) => b.id === selectedBranchId) ?? branches[0] ?? null;

  const handleRefresh = () => {
    switch (currentTab) {
      case 'overview':
        void loadOverview();
        break;
      case 'templates':
        void loadTemplates();
        break;
      case 'weekly':
        void loadTeamSchedule();
        void loadTemplates();
        break;
      case 'preferences':
        void loadPreferences();
        break;
      case 'overrides':
        void loadOverrides();
        break;
      case 'blocked':
        void loadBlockedTimes();
        break;
    }
    void refetchStaffMembers();
  };

  const showError = (err: unknown, fallback: string) => {
    showToast({
      variant: 'error',
      message: isSmsApiError(err) ? err.message : fallback,
    });
  };

  const handleCreateTemplate = async (payload: CreateShiftTemplatePayload) => {
    setActionLoading(true);
    try {
      await staffSchedulingApi.createShiftTemplate(payload, effectiveOrgId);
      showToast({
        variant: 'success',
        message: 'Shift template created successfully.',
      });
      invalidateSchedulingCache('templates');
      invalidateSchedulingCache('overview');
      setTemplateModalOpen(false);
    } catch (err) {
      showError(err, 'Failed to create shift template');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateTemplate = async (
    templateId: string,
    payload: UpdateShiftTemplatePayload,
  ) => {
    try {
      await staffSchedulingApi.updateShiftTemplate(
        templateId,
        payload,
        effectiveOrgId,
      );
      showToast({
        variant: 'success',
        message: 'Shift template updated successfully.',
      });
      invalidateSchedulingCache('templates');
      invalidateSchedulingCache('overview');
    } catch (err) {
      showError(err, 'Failed to update shift template');
      throw err;
    }
  };

  const handleRetireTemplate = async (templateId: string) => {
    try {
      await staffSchedulingApi.retireShiftTemplate(templateId, effectiveOrgId);
      showToast({ variant: 'success', message: 'Shift template retired.' });
      invalidateSchedulingCache('templates');
      invalidateSchedulingCache('overview');
    } catch (err) {
      showError(err, 'Failed to retire shift template');
      throw err;
    }
  };

  const handleReactivateTemplate = async (templateId: string) => {
    try {
      await staffSchedulingApi.reactivateShiftTemplate(
        templateId,
        effectiveOrgId,
      );
      showToast({ variant: 'success', message: 'Shift template reactivated.' });
      invalidateSchedulingCache('templates');
      invalidateSchedulingCache('overview');
    } catch (err) {
      showError(err, 'Failed to reactivate shift template');
      throw err;
    }
  };

  const handleDeleteTemplate = async (templateId: string) => {
    try {
      await staffSchedulingApi.deleteShiftTemplate(templateId, effectiveOrgId);
      showToast({ variant: 'success', message: 'Shift template deleted.' });
      invalidateSchedulingCache('templates');
      invalidateSchedulingCache('overview');
    } catch (err) {
      showError(err, 'Failed to delete shift template');
      throw err;
    }
  };

  const handleSaveSchedule = async (payload: SaveWeeklySchedulePayload) => {
    try {
      await staffSchedulingApi.saveWeeklySchedule(payload, effectiveOrgId);
      showToast({
        variant: 'success',
        message: 'Weekly schedule saved successfully.',
      });
      invalidateSchedulingCache('teamSchedule');
      invalidateSchedulingCache('overview');
    } catch (err) {
      showError(err, 'Failed to save weekly schedule');
      throw err;
    }
  };

  const handleCopySchedule = async (payload: CopyWeeklySchedulePayload) => {
    setActionLoading(true);
    try {
      await staffSchedulingApi.copyWeeklySchedule(payload, effectiveOrgId);
      showToast({
        variant: 'success',
        message: 'Weekly schedule copied successfully.',
      });
      invalidateSchedulingCache('teamSchedule');
      invalidateSchedulingCache('overview');
      setCopyModalOpen(false);
    } catch (err) {
      showError(err, 'Failed to copy weekly schedule');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreatePreference = async (
    payload: CreateAvailabilityPreferencePayload,
  ) => {
    setActionLoading(true);
    try {
      await staffSchedulingApi.createAvailabilityPreference(
        payload,
        effectiveOrgId,
      );
      showToast({
        variant: 'success',
        message: 'Availability preference saved.',
      });
      invalidateSchedulingCache('preferences');
      setPreferenceModalOpen(false);
    } catch (err) {
      showError(err, 'Failed to save availability preference');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdatePreference = async (
    preferenceId: string,
    payload: UpdateAvailabilityPreferencePayload,
  ) => {
    try {
      await staffSchedulingApi.updateAvailabilityPreference(
        preferenceId,
        payload,
        effectiveOrgId,
      );
      showToast({
        variant: 'success',
        message: 'Availability preference updated.',
      });
      invalidateSchedulingCache('preferences');
    } catch (err) {
      showError(err, 'Failed to update availability preference');
      throw err;
    }
  };

  const handleDeletePreference = async (preferenceId: string) => {
    try {
      await staffSchedulingApi.deleteAvailabilityPreference(
        preferenceId,
        effectiveOrgId,
      );
      showToast({
        variant: 'success',
        message: 'Availability preference removed.',
      });
      invalidateSchedulingCache('preferences');
    } catch (err) {
      showError(err, 'Failed to remove availability preference');
      throw err;
    }
  };

  const handleCreateOverride = async (payload: CreateScheduleOverridePayload) => {
    setActionLoading(true);
    try {
      await staffSchedulingApi.createScheduleOverride(payload, effectiveOrgId);
      showToast({ variant: 'success', message: 'Schedule override saved.' });
      invalidateSchedulingCache('overrides');
      invalidateSchedulingCache('teamSchedule');
      invalidateSchedulingCache('overview');
      setOverrideModalOpen(false);
    } catch (err) {
      showError(err, 'Failed to create schedule override');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateSwap = async (payload: CreateShiftSwapPayload) => {
    try {
      await staffSchedulingApi.createShiftSwap(payload, effectiveOrgId);
      showToast({
        variant: 'success',
        message: 'Shift swap request submitted.',
      });
      invalidateSchedulingCache('overrides');
      invalidateSchedulingCache('teamSchedule');
    } catch (err) {
      showError(err, 'Failed to submit shift swap request');
      throw err;
    }
  };

  const handleReviewOverride = async (
    overrideId: string,
    payload: ReviewOverridePayload,
  ) => {
    try {
      await staffSchedulingApi.reviewScheduleOverride(
        overrideId,
        payload,
        effectiveOrgId,
      );
      showToast({
        variant: 'success',
        message: `Override ${payload.status}.`,
      });
      invalidateSchedulingCache('overrides');
      invalidateSchedulingCache('teamSchedule');
    } catch (err) {
      showError(err, 'Failed to review schedule override');
      throw err;
    }
  };

  const handleCancelOverride = async (overrideId: string) => {
    try {
      await staffSchedulingApi.cancelScheduleOverride(
        overrideId,
        effectiveOrgId,
      );
      showToast({
        variant: 'success',
        message: 'Schedule override cancelled.',
      });
      invalidateSchedulingCache('overrides');
      invalidateSchedulingCache('teamSchedule');
    } catch (err) {
      showError(err, 'Failed to cancel schedule override');
      throw err;
    }
  };

  const handleCreateBlockedTime = async (payload: CreateBlockedTimePayload) => {
    setActionLoading(true);
    try {
      await staffSchedulingApi.createBlockedTime(payload, effectiveOrgId);
      showToast({ variant: 'success', message: 'Blocked time created.' });
      invalidateSchedulingCache('blockedTimes');
      invalidateSchedulingCache('teamSchedule');
      invalidateSchedulingCache('overview');
      setBlockModalOpen(false);
    } catch (err) {
      showError(err, 'Failed to create blocked time');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleBulkCreateBlockedTime = async (
    payload: BulkCreateBlockedTimePayload,
  ) => {
    setActionLoading(true);
    try {
      await staffSchedulingApi.bulkCreateBlockedTime(payload, effectiveOrgId);
      showToast({ variant: 'success', message: 'Bulk blocked time created.' });
      invalidateSchedulingCache('blockedTimes');
      invalidateSchedulingCache('teamSchedule');
      invalidateSchedulingCache('overview');
      setBlockModalOpen(false);
    } catch (err) {
      showError(err, 'Failed to create bulk blocked time');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelBlockedTime = async (blockId: string) => {
    try {
      await staffSchedulingApi.cancelBlockedTime(blockId, effectiveOrgId);
      showToast({ variant: 'success', message: 'Blocked time cancelled.' });
      invalidateSchedulingCache('blockedTimes');
      invalidateSchedulingCache('teamSchedule');
    } catch (err) {
      showError(err, 'Failed to cancel blocked time');
      throw err;
    }
  };

  const handleTopActionClick = () => {
    switch (currentTab) {
      case 'templates':
        setTemplateModalOpen(true);
        break;
      case 'preferences':
        setPreferenceModalOpen(true);
        break;
      case 'overrides':
        setOverrideModalOpen(true);
        break;
      case 'blocked':
        setBlockModalOpen(true);
        break;
    }
  };

  const tabHeader = TAB_CONFIG[currentTab];

  return (
    <SMSScreen
      scrollable
      keyboardAware
      header={
        <AppHeader
          testID="staff-scheduling-header"
          title={tabHeader.title}
          subtitle={
            activeBranch
              ? `${activeBranch.name} • ${tabHeader.subtitle}`
              : tabHeader.subtitle
          }
          onBackPress={() => router.back()}
          rightAction={
            <View style={styles.headerActions}>
              {tabHeader.actionLabel && canCreate ? (
                <SMSButton
                  testID="scheduling-top-action-btn"
                  title={tabHeader.actionLabel}
                  variant="secondary"
                  size="sm"
                  leftIcon={<Plus size={14} color={theme.colors.primary} />}
                  onPress={handleTopActionClick}
                />
              ) : (
                <SMSIconButton
                  testID="scheduling-refresh-btn"
                  accessibilityLabel="Refresh scheduling data"
                  variant="ghost"
                  onPress={handleRefresh}
                  icon={<RefreshCw size={18} color="#FFFFFF" />}
                />
              )}
            </View>
          }
        />
      }
    >
      <View style={styles.container}>
        <SMSTabs
          testID="scheduling-workspace-tabs"
          scrollable
          items={WORKSPACE_TABS}
          activeKey={currentTab}
          onChange={setCurrentTab}
        />

        {branches.length > 1 ? (
          <SMSDropdown
            testID="scheduling-branch-select"
            label="Active Branch"
            options={branches.map((b) => ({
              value: b.id,
              label: `${b.name}${b.code ? ` (${b.code})` : ''}`,
            }))}
            value={selectedBranchId}
            onChange={setSelectedBranchId}
          />
        ) : null}

        {error ? (
          <SMSErrorState
            title="Unable to Load Scheduling"
            message={error}
            onRetry={handleRefresh}
          />
        ) : null}

        {currentTab === 'overview' ? (
          <SchedulingOverviewTab
            overview={overview}
            loading={loading}
            canCreate={canCreate}
            onNavigateTab={setCurrentTab}
            onOpenOverrideModal={() => setOverrideModalOpen(true)}
            onOpenBlockModal={() => setBlockModalOpen(true)}
            onOpenCopyModal={() => setCopyModalOpen(true)}
          />
        ) : null}

        {currentTab === 'templates' ? (
          <ShiftTemplatesTab
            templates={templates}
            branches={branches}
            branchId={selectedBranchId}
            loading={loading}
            onCreate={handleCreateTemplate}
            onUpdate={handleUpdateTemplate}
            onRetire={handleRetireTemplate}
            onReactivate={handleReactivateTemplate}
            onDelete={handleDeleteTemplate}
          />
        ) : null}

        {currentTab === 'weekly' ? (
          <WeeklyScheduleBuilderTab
            teamSchedule={teamSchedule}
            templates={templates}
            preferences={preferences}
            staffList={staffList}
            organizationId={effectiveOrgId}
            branchId={selectedBranchId}
            selectedWeekStartDate={selectedWeekStartDate}
            onChangeWeekStartDate={setSelectedWeekStartDate}
            loading={loading}
            onSaveSchedule={handleSaveSchedule}
            onCopySchedule={handleCopySchedule}
            onCreateOverride={handleCreateOverride}
          />
        ) : null}

        {currentTab === 'preferences' ? (
          <AvailabilityPreferencesTab
            preferences={preferences}
            staffList={staffList}
            branchId={selectedBranchId}
            loading={loading}
            onCreate={handleCreatePreference}
            onUpdate={handleUpdatePreference}
            onDelete={handleDeletePreference}
          />
        ) : null}

        {currentTab === 'overrides' ? (
          <ScheduleOverridesTab
            overrides={overrides}
            staffList={staffList}
            branchId={selectedBranchId}
            loading={loading}
            onCreateOverride={handleCreateOverride}
            onCreateSwap={handleCreateSwap}
            onReview={handleReviewOverride}
            onCancel={handleCancelOverride}
          />
        ) : null}

        {currentTab === 'blocked' ? (
          <BlockedTimeTab
            blockedTimes={blockedTimes}
            staffList={staffList}
            branches={branches}
            selectedBranchId={selectedBranchId}
            loading={loading}
            onCreate={handleCreateBlockedTime}
            onBulkCreate={handleBulkCreateBlockedTime}
            onCancel={handleCancelBlockedTime}
          />
        ) : null}

        <ShiftTemplateModal
          visible={templateModalOpen}
          onClose={() => setTemplateModalOpen(false)}
          onSubmit={(payload) =>
            handleCreateTemplate(payload as CreateShiftTemplatePayload)
          }
          branches={branches}
          loading={actionLoading}
        />

        <PreferenceModal
          visible={preferenceModalOpen}
          onClose={() => setPreferenceModalOpen(false)}
          onSubmit={handleCreatePreference}
          staffList={staffList}
          staffName={staffList[0]?.fullName}
          loading={actionLoading}
        />

        <ScheduleOverrideModal
          visible={overrideModalOpen}
          onClose={() => setOverrideModalOpen(false)}
          onSubmit={handleCreateOverride}
          staffList={staffList}
          loading={actionLoading}
        />

        <BlockedTimeModal
          visible={blockModalOpen}
          onClose={() => setBlockModalOpen(false)}
          onSubmit={async (payload) => {
            if ('staffIds' in payload) {
              await handleBulkCreateBlockedTime(payload);
            } else {
              await handleCreateBlockedTime(payload);
            }
          }}
          staffList={staffList}
          branches={branches}
          currentBranchId={selectedBranchId}
          loading={actionLoading}
        />

        <CopyScheduleModal
          visible={copyModalOpen}
          onClose={() => setCopyModalOpen(false)}
          onSubmit={handleCopySchedule}
          staffList={staffList}
          loading={actionLoading}
        />
      </View>
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, paddingBottom: 24 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
