import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Building2,
  Link,
  Scissors,
  Trash2,
  Unlink,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, usePermission, useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import {
  SMSAvatar,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSTabs,
} from '@/components/ui';
import { staffApi } from '../api/staff.api';
import { useStaffDetail } from '../hooks/useStaff';
import { StaffStatusBadge } from '../components/StaffStatusBadge';
import { StatusChangeModal } from '../components/modals/StatusChangeModal';
import { LinkUserModal } from '../components/modals/LinkUserModal';
import {
  StaffOverviewTab,
  type StaffDetailTabKey,
} from '../components/tabs/StaffOverviewTab';
import { StaffContactTab } from '../components/tabs/StaffContactTab';
import { StaffEmploymentTab } from '../components/tabs/StaffEmploymentTab';
import { StaffSkillsTab } from '../components/tabs/StaffSkillsTab';
import { StaffDocumentsTab } from '../components/tabs/StaffDocumentsTab';
import { StaffBranchesTab } from '../components/tabs/StaffBranchesTab';

const TABS: { key: StaffDetailTabKey; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'contact', label: 'Contact & Emergency' },
  { key: 'employment', label: 'Employment & Timeline' },
  { key: 'skills', label: 'Skills & Qualifications' },
  { key: 'documents', label: 'Documents & Contracts' },
  { key: 'branches', label: 'Branches' },
];

export interface StaffDetailsScreenProps {
  staffId: string;
  initialTab?: string;
}

export function StaffDetailsScreen({
  staffId,
  initialTab,
}: StaffDetailsScreenProps) {
  const router = useRouter();
  const theme = useSmsTheme();
  const { branches } = useBranch();
  const { showToast } = useToast();

  const {
    effectiveOrgId,
    staff,
    loading,
    isError,
    error,
    refetch,
    updateStatus,
    linkUser,
    unlinkUser,
    unlinkingUser,
    deleteStaff,
    upsertContacts,
    createEmergencyContact,
    updateEmergencyContact,
    deleteEmergencyContact,
    createEmploymentHistory,
    createQualification,
    deleteQualification,
    createDocument,
    deleteDocument,
    addSecondaryBranch,
    endSecondaryBranch,
    transferHomeBranch,
    actionLoading,
  } = useStaffDetail(staffId);

  const { can } = usePermission(staff?.homeBranchId ?? undefined);

  const [activeTab, setActiveTab] = useState<StaffDetailTabKey>(() => {
    const candidate = (initialTab ?? 'overview') as StaffDetailTabKey;
    return TABS.some((t) => t.key === candidate) ? candidate : 'overview';
  });
  const [statusOpen, setStatusOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [revealingNid, setRevealingNid] = useState(false);

  const canManageStatus =
    can('staff.manage') || can('staff.manage_status') || can('staff.update');
  const canLinkAccount = can('staff.manage') || can('staff.link_user');
  const canTerminate =
    can('staff.manage') || can('staff.delete') || can('staff.terminate');

  const skillTags = useMemo(
    () =>
      (staff?.qualifications ?? []).filter((q) => q.recordType === 'skill_tag'),
    [staff?.qualifications],
  );
  const formalQualifications = useMemo(
    () =>
      (staff?.qualifications ?? []).filter(
        (q) => q.recordType === 'formal_qualification',
      ),
    [staff?.qualifications],
  );

  const handleRevealNationalId = async () => {
    try {
      setRevealingNid(true);
      return await staffApi.revealNationalId(staffId, effectiveOrgId);
    } catch (err) {
      showToast({
        variant: 'error',
        message: isSmsApiError(err)
          ? err.message
          : 'Failed to reveal National ID',
      });
      return null;
    } finally {
      setRevealingNid(false);
    }
  };

  return (
    <SMSScreen
      scrollable
      keyboardAware
      header={
        <AppHeader
          testID="staff-details-header"
          title={staff?.fullName ?? 'Employee Profile'}
          subtitle={
            staff?.employeeCode
              ? `${staff.employeeCode} • ${staff.homeBranch?.name ?? 'Staff'}`
              : 'HR Profile'
          }
          onBackPress={() => router.back()}
        />
      }
    >
      {loading ? (
        <SMSLoading label="Loading employee profile..." />
      ) : isError || !staff ? (
        <SMSErrorState
          title="Employee Not Found"
          message={error ?? 'Failed to load employee profile'}
          retryLabel="Retry"
          onRetry={refetch}
        />
      ) : (
        <View style={styles.container}>
          <SMSCard testID="staff-details-hero" style={styles.heroCard}>
            <View style={styles.heroRow}>
              <SMSAvatar
                name={staff.fullName}
                uri={staff.profilePhotoUrl}
                size="lg"
                goldRing
              />
              <View style={styles.heroMeta}>
                <View style={styles.nameBadges}>
                  <Text
                    testID="staff-details-name"
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.md,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {staff.fullName}
                  </Text>
                  <StaffStatusBadge status={staff.employmentStatus} />
                  {staff.hasMissingEmergencyContact ? (
                    <View
                      style={[
                        styles.warnPill,
                        {
                          backgroundColor: theme.colors.warningSoft,
                          borderRadius: theme.radius.pill,
                        },
                      ]}
                    >
                      <AlertTriangle size={11} color={theme.colors.warning} />
                      <Text style={{ color: theme.colors.warning, fontSize: 10 }}>
                        No Emergency Contact
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                  {staff.employeeCode} •{' '}
                  {staff.currentEmployment?.designation || 'Staff Member'} •{' '}
                  {staff.currentEmployment?.department || 'Operations'}
                </Text>

                {staff.homeBranch?.name ? (
                  <View style={styles.branchLine}>
                    <Building2 size={12} color={theme.colors.textMuted} />
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      {staff.homeBranch.name}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            <View style={styles.actionsWrap}>
              <SMSButton
                testID="staff-details-designations-btn"
                title="Services & Designations"
                variant="primary"
                size="sm"
                leftIcon={<Scissors size={14} color={theme.colors.onPrimary} />}
                onPress={() =>
                  router.push(`/(staff)/designations/${staff.id}` as never)
                }
              />

              {canManageStatus ? (
                <SMSButton
                  testID="staff-details-status-btn"
                  title="Change Status"
                  variant="outline"
                  size="sm"
                  onPress={() => setStatusOpen(true)}
                />
              ) : null}

              {canLinkAccount ? (
                !staff.user ? (
                  <SMSButton
                    testID="staff-details-link-btn"
                    title="Link Account"
                    variant="outline"
                    size="sm"
                    leftIcon={<Link size={13} color={theme.colors.primary} />}
                    onPress={() => setLinkOpen(true)}
                  />
                ) : (
                  <SMSButton
                    testID="staff-details-unlink-btn"
                    title="Unlink Account"
                    variant="outline"
                    size="sm"
                    leftIcon={<Unlink size={13} color={theme.colors.danger} />}
                    loading={unlinkingUser}
                    onPress={() => void unlinkUser()}
                  />
                )
              ) : null}

              {canTerminate ? (
                <SMSButton
                  testID="staff-details-terminate-btn"
                  title="Terminate"
                  variant="outline"
                  size="sm"
                  leftIcon={<Trash2 size={13} color={theme.colors.danger} />}
                  onPress={() => setDeleteOpen(true)}
                />
              ) : null}
            </View>
          </SMSCard>

          <SMSTabs
            testID="staff-details-tabs"
            scrollable
            items={TABS}
            activeKey={activeTab}
            onChange={setActiveTab}
          />

          {activeTab === 'overview' ? (
            <StaffOverviewTab
              staff={staff}
              onOpenLinkModal={() => setLinkOpen(true)}
              onUnlinkUser={() => void unlinkUser()}
              onTabChange={setActiveTab}
              unlinking={unlinkingUser}
            />
          ) : null}

          {activeTab === 'contact' ? (
            <StaffContactTab
              staff={staff}
              contacts={staff.contacts}
              emergencyContacts={
                staff.emergencyContacts ?? staff.staffEmergencyContacts ?? []
              }
              onUpdateContacts={upsertContacts}
              onRevealNationalId={handleRevealNationalId}
              onCreateEmergencyContact={createEmergencyContact}
              onUpdateEmergencyContact={updateEmergencyContact}
              onDeleteEmergencyContact={deleteEmergencyContact}
              savingContacts={actionLoading}
              revealingNationalId={revealingNid}
            />
          ) : null}

          {activeTab === 'employment' ? (
            <StaffEmploymentTab
              staff={staff}
              history={
                staff.employmentHistory ?? staff.staffEmploymentHistory ?? []
              }
              onRecordChange={createEmploymentHistory}
              loading={actionLoading}
            />
          ) : null}

          {activeTab === 'skills' ? (
            <StaffSkillsTab
              branchId={staff.homeBranchId}
              skills={skillTags}
              qualifications={formalQualifications}
              onAddSkill={createQualification}
              onRemoveSkill={deleteQualification}
              onAddQualification={createQualification}
              onRemoveQualification={deleteQualification}
              loading={actionLoading}
            />
          ) : null}

          {activeTab === 'documents' ? (
            <StaffDocumentsTab
              branchId={staff.homeBranchId}
              documents={staff.documents ?? staff.staffDocuments ?? []}
              onUploadDocument={createDocument}
              onDeleteDocument={deleteDocument}
              loading={actionLoading}
            />
          ) : null}

          {activeTab === 'branches' ? (
            <StaffBranchesTab
              staff={staff}
              branches={branches}
              onAddSecondaryBranch={addSecondaryBranch}
              onEndSecondaryBranch={endSecondaryBranch}
              onTransferHomeBranch={transferHomeBranch}
              loading={actionLoading}
            />
          ) : null}

          <StatusChangeModal
            visible={statusOpen}
            onClose={() => setStatusOpen(false)}
            staff={staff}
            loading={actionLoading}
            onConfirm={async (newStatus, reason) => {
              await updateStatus(newStatus, reason);
              setStatusOpen(false);
            }}
          />

          <LinkUserModal
            visible={linkOpen}
            onClose={() => setLinkOpen(false)}
            staff={staff}
            loading={actionLoading}
            onLink={async (userId) => {
              await linkUser(userId);
              setLinkOpen(false);
            }}
          />

          <SMSConfirmationDialog
            visible={deleteOpen}
            title={`Terminate Employee – ${staff.fullName}`}
            message={`Are you sure you want to terminate ${staff.fullName} (${staff.employeeCode})? If historical transactions exist, the employee profile will be archived and marked as Terminated without deleting historical data.`}
            confirmLabel="Confirm Termination"
            destructive
            loading={actionLoading}
            onCancel={() => setDeleteOpen(false)}
            onConfirm={async () => {
              await deleteStaff();
              setDeleteOpen(false);
              router.replace('/(staff)/employees' as never);
            }}
          />
        </View>
      )}
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, paddingBottom: 24 },
  heroCard: { gap: 12 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroMeta: { flex: 1, gap: 4 },
  nameBadges: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  warnPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  branchLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
