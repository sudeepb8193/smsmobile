import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, Star, User } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import { SMSAvatar, SMSBadge, SMSButton, SMSCard, SMSTabs } from '@/components/ui';
import { StaffDesignationsTab, getDesignationDisplayLabel } from '../components/StaffDesignationsTab';
import { StaffSkillRatingsTab } from '../components/StaffSkillRatingsTab';
import { StaffServiceAssignmentsTab } from '../components/StaffServiceAssignmentsTab';
import { StaffBranchAvailabilityTab } from '../components/StaffBranchAvailabilityTab';
import { StaffCommissionRatesTab } from '../components/StaffCommissionRatesTab';
import {
  useStaffDesignation,
  useStaffWorkspaceProfile,
} from '../hooks/useStaffDesignation';
import type { WorkspaceTabKey } from '../types';

export interface StaffDesignationWorkspaceScreenProps {
  staffId: string;
  initialTab?: string;
}

export function StaffDesignationWorkspaceScreen({
  staffId,
  initialTab,
}: StaffDesignationWorkspaceScreenProps) {
  const router = useRouter();
  const theme = useSmsTheme();
  const { can, canAccessRoute } = usePermission();
  const isServiceStaffOnly =
    canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.SERVICE_STAFF] }) &&
    !canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      ],
    });

  const {
    effectiveOrgId,
    staff,
    staffLoading,
    staffError,
    refetchStaff,
    canViewDesignations,
    canViewSkills,
    canViewServices,
    canViewBranches,
    canViewCommission,
    allowedTabs,
    activeTab,
    setActiveTab,
  } = useStaffWorkspaceProfile(staffId, initialTab);

  const {
    loading: moduleLoading,
    error: moduleError,
    refresh,
    designationsData,
    skillsData,
    servicesData,
    availableCatalog,
    hasMoreCatalog,
    isFetchingMoreCatalog,
    loadMoreCatalog,
    branchAvailabilityData,
    commissionData,
    addDesignation,
    updateDesignation,
    setPrimary,
    deleteDesignation,
    addSkill,
    updateSkill,
    verifySkill,
    rejectSkill,
    deleteSkill,
    assignBulk,
    updateAssignment,
    unassign,
    setBranchOverride,
    removeBranchOverride,
    setCommissionEligible,
    createCommOverride,
    updateCommOverride,
    deleteCommOverride,
  } = useStaffDesignation(staffId, effectiveOrgId, activeTab);

  const branchExceptionsCount = useMemo(
    () =>
      branchAvailabilityData.matrix.reduce(
        (acc, m) => acc + (m.exceptionsCount || 0),
        0,
      ),
    [branchAvailabilityData.matrix],
  );

  const tabItems = useMemo(() => {
    const items: { key: WorkspaceTabKey; label: string; badgeCount?: number }[] =
      [];
    if (canViewDesignations) {
      items.push({
        key: 'designations',
        label: 'Designations',
        badgeCount: designationsData.designations.length,
      });
    }
    if (canViewSkills) {
      items.push({
        key: 'skills',
        label: 'Skills & Techniques',
        badgeCount: skillsData.skills.length,
      });
    }
    if (canViewServices) {
      items.push({
        key: 'services',
        label: 'Services Assigned',
        badgeCount: servicesData.assignments.length,
      });
    }
    if (canViewBranches) {
      items.push({
        key: 'branches',
        label: 'Branch Availability',
        badgeCount: branchExceptionsCount,
      });
    }
    if (canViewCommission) {
      items.push({
        key: 'commission',
        label: 'Commission Rules',
        badgeCount: commissionData.overrides.length,
      });
    }
    return items;
  }, [
    canViewDesignations,
    canViewSkills,
    canViewServices,
    canViewBranches,
    canViewCommission,
    designationsData.designations.length,
    skillsData.skills.length,
    servicesData.assignments.length,
    branchExceptionsCount,
    commissionData.overrides.length,
  ]);

  const primaryDes = designationsData.primaryDesignation;

  return (
    <SMSScreen
      scrollable
      keyboardAware
      header={
        <AppHeader
          testID="staff-workspace-header"
          title={staff?.fullName ?? 'Staff Designation Workspace'}
          subtitle={
            staff?.employeeCode
              ? `${staff.employeeCode} • ${staff.homeBranch?.name ?? 'Staff'}`
              : 'Designations, Skills & Services'
          }
          onBackPress={() => router.back()}
        />
      }
    >
      {staffLoading ? (
        <SMSLoading label="Loading employee professional profile & services..." />
      ) : staffError || !staff ? (
        <SMSErrorState
          title="Employee Not Found"
          message={
            staffError ??
            'The requested employee profile does not exist or is outside your scope.'
          }
          retryLabel="Retry"
          onRetry={refetchStaff}
        />
      ) : (
        <View style={styles.content}>
          <SMSCard testID="staff-workspace-hero" style={styles.heroCard}>
            <View style={styles.heroRow}>
              <SMSAvatar
                name={staff.fullName}
                uri={staff.profilePhotoUrl}
                size="lg"
                goldRing
              />
              <View style={styles.heroMeta}>
                <View style={styles.nameBadgeRow}>
                  <Text
                    testID="staff-workspace-name"
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.md,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {staff.fullName}
                  </Text>
                  <SMSBadge label={staff.employeeCode} variant="neutral" size="sm" />
                  <SMSBadge
                    label={staff.employmentStatus}
                    variant={
                      staff.employmentStatus === 'active' ? 'success' : 'neutral'
                    }
                    size="sm"
                  />
                </View>

                {primaryDes ? (
                  <View
                    style={[
                      styles.primaryPill,
                      {
                        backgroundColor: theme.colors.primarySoft,
                        borderColor: theme.colors.primary,
                        borderRadius: theme.radius.pill,
                      },
                    ]}
                  >
                    <Star
                      size={11}
                      color={theme.colors.primary}
                      fill={theme.colors.primary}
                    />
                    <Text
                      style={{
                        color: theme.colors.primary,
                        fontSize: 11,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      {getDesignationDisplayLabel(primaryDes)}
                    </Text>
                  </View>
                ) : (
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: theme.typography.fontSizes.xs,
                      fontStyle: 'italic',
                    }}
                  >
                    No primary designation set
                  </Text>
                )}

                <View style={styles.subMetaRow}>
                  {staff.homeBranch?.name ? (
                    <View style={styles.branchRow}>
                      <Building2 size={12} color={theme.colors.textMuted} />
                      <Text
                        style={{
                          color: theme.colors.textSecondary,
                          fontSize: 11,
                        }}
                      >
                        Home:{' '}
                        <Text style={{ fontWeight: theme.typography.fontWeights.bold }}>
                          {staff.homeBranch.name}
                        </Text>
                      </Text>
                    </View>
                  ) : null}
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    HR Role: {staff.currentEmployment?.designation || 'Staff'}
                  </Text>
                </View>
              </View>
            </View>
            {can('staff.view') ? (
              <SMSButton
                testID="staff-workspace-hr-details-btn"
                title={isServiceStaffOnly ? 'My HR Profile' : 'View HR Details'}
                variant="outline"
                size="sm"
                leftIcon={<User size={14} color={theme.colors.primary} />}
                onPress={() =>
                  router.push(
                    (isServiceStaffOnly
                      ? '/(staff)/employees/me'
                      : `/(staff)/employees/${staff.id}`) as never,
                  )
                }
              />
            ) : null}
          </SMSCard>

          {allowedTabs.length === 0 ? (
            <SMSCard testID="workspace-no-permission-card">
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.sm,
                  textAlign: 'center',
                }}
              >
                You do not have permission to view designation, skill, service or commission configuration.
              </Text>
            </SMSCard>
          ) : (
            <>
              <SMSTabs
                testID="staff-workspace-tabs"
                scrollable
                items={tabItems}
                activeKey={activeTab}
                onChange={setActiveTab}
              />

              {moduleLoading ? (
                <SMSLoading label="Loading tab data..." />
              ) : moduleError ? (
                <SMSErrorState
                  title="Unable to Load Section"
                  message={moduleError}
                  onRetry={refresh}
                />
              ) : (
                <>
                  {activeTab === 'designations' && canViewDesignations ? (
                    <StaffDesignationsTab
                      designations={designationsData.designations}
                      primaryDesignation={designationsData.primaryDesignation}
                      branchId={staff.homeBranchId}
                      onAddDesignation={addDesignation}
                      onUpdateDesignation={updateDesignation}
                      onSetPrimary={setPrimary}
                      onDeleteDesignation={deleteDesignation}
                      loading={moduleLoading}
                    />
                  ) : null}

                  {activeTab === 'skills' && canViewSkills ? (
                    <StaffSkillRatingsTab
                      skills={skillsData.skills}
                      staffUserId={staff.userId}
                      branchId={staff.homeBranchId}
                      onAddSkill={addSkill}
                      onUpdateSkill={updateSkill}
                      onVerifySkill={verifySkill}
                      onRejectSkill={rejectSkill}
                      onDeleteSkill={deleteSkill}
                      loading={moduleLoading}
                    />
                  ) : null}

                  {activeTab === 'services' && canViewServices ? (
                    <StaffServiceAssignmentsTab
                      assignments={servicesData.assignments}
                      availableCatalog={availableCatalog}
                      hasMoreCatalog={hasMoreCatalog}
                      isFetchingMoreCatalog={isFetchingMoreCatalog}
                      onLoadMoreCatalog={loadMoreCatalog}
                      branchId={staff.homeBranchId}
                      onAssignBulk={assignBulk}
                      onUpdateAssignment={updateAssignment}
                      onUnassign={unassign}
                      onNavigateToBranchAvailability={() => {
                        if (canViewBranches) {
                          setActiveTab('branches');
                        }
                      }}
                      loading={moduleLoading}
                    />
                  ) : null}

                  {activeTab === 'branches' && canViewBranches ? (
                    <StaffBranchAvailabilityTab
                      assignedBranches={branchAvailabilityData.assignedBranches}
                      matrix={branchAvailabilityData.matrix}
                      branchId={staff.homeBranchId}
                      onSetOverride={setBranchOverride}
                      onRemoveOverride={removeBranchOverride}
                      loading={moduleLoading}
                    />
                  ) : null}

                  {activeTab === 'commission' && canViewCommission ? (
                    <StaffCommissionRatesTab
                      staffId={staff.id}
                      isCommissionEligible={commissionData.isCommissionEligible}
                      overrides={commissionData.overrides}
                      resolvedServices={commissionData.resolvedServices}
                      branchId={staff.homeBranchId}
                      onSetEligibility={setCommissionEligible}
                      onCreateOverride={createCommOverride}
                      onUpdateOverride={updateCommOverride}
                      onDeleteOverride={deleteCommOverride}
                      loading={moduleLoading}
                    />
                  ) : null}
                </>
              )}
            </>
          )}
        </View>
      )}
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, paddingBottom: 20 },
  heroCard: { gap: 8 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroMeta: { flex: 1, gap: 6 },
  nameBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  primaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  subMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  branchRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
