import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Clock,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { AppHeader, SMSScreen } from '@/components/layout';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSInput,
} from '@/components/ui';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import { useStaffOverrides } from '../hooks/useRolePermission';
import { RolePermissionNavTabs } from '../components/RolePermissionNavTabs';
import { StaffOverrideModal } from '../components/StaffOverrideModal';
import type { StaffOverrideItem, StaffOverrideTargetInfo } from '../types';

function formatStaffDisplayName(staff: StaffOverrideTargetInfo | null): string {
  if (!staff) return 'Staff Member';
  if (staff.fullName) return staff.fullName;
  const first = staff.firstName ?? staff.user?.firstName ?? '';
  const last = staff.lastName ?? staff.user?.lastName ?? '';
  const joined = `${first} ${last}`.trim();
  return joined || staff.employeeCode || staff.id;
}

function getExpiryBadge(expiresAt?: string | null): {
  label: string;
  variant: 'neutral' | 'gold' | 'danger' | 'success';
} {
  if (!expiresAt) return { label: 'Permanent', variant: 'neutral' };
  const ts = new Date(expiresAt).getTime();
  if (Number.isNaN(ts)) return { label: expiresAt, variant: 'neutral' };
  const diff = ts - Date.now();
  if (diff <= 0) return { label: 'Expired', variant: 'danger' };
  if (diff <= 48 * 3600 * 1000) return { label: 'Expiring Soon', variant: 'gold' };
  return {
    label: `Expires ${new Date(expiresAt).toLocaleDateString()}`,
    variant: 'success',
  };
}

export function StaffOverridesScreen() {
  const router = useRouter();
  const theme = useSmsTheme();

  const [staffInput, setStaffInput] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deletingOverride, setDeletingOverride] = useState<StaffOverrideItem | null>(null);

  const {
    activeStaffId,
    lookupStaff,
    staff,
    overrides,
    effectivePermissions,
    resolvedCount,
    branches,
    availablePermissions,
    isLoading,
    error,
    createOverride,
    isCreatingOverride,
    deleteOverride,
    isDeletingOverride,
    refetch,
  } = useStaffOverrides();

  const handleLookup = () => {
    lookupStaff(staffInput);
  };

  const handleConfirmDelete = async () => {
    if (!deletingOverride) return;
    try {
      await deleteOverride(deletingOverride.id);
      setDeletingOverride(null);
    } catch {
      // Mutation toast handles API failure
    }
  };

  const staffName = formatStaffDisplayName(staff);

  return (
    <SMSScreen
      scrollable
      keyboardAware
      header={
        <AppHeader
          testID="staff-overrides-header"
          title="Staff Permission Overrides"
          subtitle="Individual Exceptions & Effective Access"
          onBackPress={() => router.back()}
        />
      }
    >
      <RolePermissionNavTabs activeTab="overrides" />

      {/* Staff Lookup Card */}
      <SMSCard style={styles.card}>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.sm,
            fontWeight: theme.typography.fontWeights.bold,
          }}
        >
          Lookup Staff Member
        </Text>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            marginBottom: 8,
          }}
        >
          Enter a Staff UUID or Employee Code to inspect or override permissions.
        </Text>

        <View style={styles.lookupRow}>
          <SMSInput
            testID="staff-lookup-input"
            placeholder="Staff ID or Employee Code..."
            value={staffInput}
            onChangeText={setStaffInput}
            autoCapitalize="none"
            autoCorrect={false}
            onSubmitEditing={handleLookup}
            containerStyle={styles.lookupInput}
          />
          <SMSButton
            testID="staff-lookup-button"
            title="Lookup"
            variant="primary"
            disabled={!staffInput.trim() || isLoading}
            leftIcon={<Search size={15} color={theme.colors.onPrimary} />}
            onPress={handleLookup}
          />
        </View>
      </SMSCard>

      {!activeStaffId ? (
        <SMSEmptyState
          title="No Staff Selected"
          description="Search by Staff ID or Employee Code above to inspect overrides and calculated effective permissions."
        />
      ) : isLoading ? (
        <SMSLoading label="Loading staff overrides & effective permissions..." />
      ) : error ? (
        <SMSErrorState
          title="Lookup Failed"
          message={error}
          onRetry={() => refetch()}
        />
      ) : (
        <>
          {/* Staff Identity Banner */}
          <SMSCard testID="staff-identity-banner" style={styles.card}>
            <View style={styles.staffTop}>
              <View style={styles.staffInfo}>
                <View style={styles.staffNameRow}>
                  <UserCheck size={17} color={theme.colors.primary} />
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.md,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {staffName}
                  </Text>
                </View>
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                    marginTop: 4,
                  }}
                >
                  {staff?.employeeCode ? `Code: ${staff.employeeCode}` : `ID: ${activeStaffId}`}
                  {staff?.branchName || staff?.branch?.name
                    ? ` • ${staff.branchName ?? staff.branch?.name}`
                    : ''}
                </Text>
                {staff?.email || staff?.user?.email ? (
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: theme.typography.fontSizes.xs,
                      marginTop: 2,
                    }}
                  >
                    {staff.email ?? staff.user?.email}
                  </Text>
                ) : null}
              </View>
              <SMSButton
                testID="open-add-override-modal-btn"
                title="Add Exception"
                variant="primary"
                size="sm"
                leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
                onPress={() => setModalOpen(true)}
              />
            </View>
          </SMSCard>

          {/* Configured Overrides */}
          <SMSCard style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <ShieldAlert size={16} color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  Configured Overrides ({overrides.length})
                </Text>
              </View>
            </View>

            {overrides.length === 0 ? (
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  marginTop: 6,
                }}
              >
                No individual exceptions configured. Permissions follow assigned roles only.
              </Text>
            ) : (
              <View style={styles.listStack}>
                {overrides.map((item) => {
                  const expiry = getExpiryBadge(item.expiresAt);
                  const isGrant = item.overrideType === 'grant';
                  return (
                    <View
                      key={item.id}
                      testID={`override-item-${item.id}`}
                      style={[
                        styles.overrideCard,
                        {
                          borderColor: theme.colors.borderSubtle,
                          backgroundColor: theme.colors.surface,
                        },
                      ]}
                    >
                      <View style={styles.overrideHeader}>
                        <View style={styles.overrideBadges}>
                          <SMSBadge
                            label={isGrant ? 'GRANT' : 'REVOKE'}
                            variant={isGrant ? 'success' : 'danger'}
                            size="sm"
                          />
                          <SMSBadge
                            label={item.branchName || 'All Branches'}
                            variant="neutral"
                            size="sm"
                          />
                          <SMSBadge
                            label={expiry.label}
                            variant={expiry.variant}
                            size="sm"
                          />
                        </View>
                        <SMSButton
                          testID={`delete-override-btn-${item.id}`}
                          title=""
                          variant="ghost"
                          size="sm"
                          leftIcon={<Trash2 size={15} color={theme.colors.danger} />}
                          onPress={() => setDeletingOverride(item)}
                        />
                      </View>

                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.sm,
                          fontWeight: theme.typography.fontWeights.semibold,
                          marginTop: 4,
                        }}
                      >
                        {item.permissionLabel || item.permissionKey}
                      </Text>
                      <Text
                        style={{
                          color: theme.colors.primary,
                          fontSize: theme.typography.fontSizes.xs,
                          fontFamily: 'monospace',
                          marginTop: 2,
                        }}
                      >
                        {item.permissionKey}
                      </Text>
                      <View style={styles.reasonRow}>
                        <Clock size={12} color={theme.colors.textMuted} />
                        <Text
                          style={{
                            flex: 1,
                            color: theme.colors.textMuted,
                            fontSize: theme.typography.fontSizes.xs,
                          }}
                        >
                          {item.reason}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </SMSCard>

          {/* Effective Permissions Preview */}
          <SMSCard style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <ShieldCheck size={16} color={theme.colors.success} />
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  Calculated Effective Permissions ({resolvedCount})
                </Text>
              </View>
            </View>

            {effectivePermissions.length === 0 ? (
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  marginTop: 6,
                }}
              >
                No effective permissions resolved for this staff member.
              </Text>
            ) : (
              <View style={styles.listStack}>
                {effectivePermissions.map((perm, idx) => (
                  <View
                    key={`${perm.permissionKey}-${idx}`}
                    style={[
                      styles.effectiveRow,
                      {
                        borderColor: theme.colors.borderSubtle,
                        backgroundColor: theme.colors.surface,
                      },
                    ]}
                  >
                    <View style={styles.effectiveLeft}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.xs,
                          fontWeight: theme.typography.fontWeights.semibold,
                        }}
                      >
                        {perm.label || perm.permissionKey}
                      </Text>
                      <Text
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: 11,
                          fontFamily: 'monospace',
                        }}
                      >
                        {perm.permissionKey}
                      </Text>
                    </View>
                    <View style={styles.effectiveBadges}>
                      {perm.isStaffOverrideGrant ? (
                        <SMSBadge label="Override" variant="gold" size="sm" />
                      ) : null}
                      <SMSBadge
                        label={
                          perm.branchScope === 'all_branches'
                            ? 'All Branches'
                            : perm.branchScope === 'own_branch'
                              ? 'Own Branch'
                              : `${perm.branchIds?.length ?? 0} branches`
                        }
                        variant="neutral"
                        size="sm"
                      />
                    </View>
                  </View>
                ))}
              </View>
            )}
          </SMSCard>
        </>
      )}

      <StaffOverrideModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        staffName={staffName}
        availablePermissions={availablePermissions}
        branches={branches}
        loading={isCreatingOverride}
        onSubmit={createOverride}
      />

      <SMSConfirmationDialog
        testID="delete-override-dialog"
        visible={Boolean(deletingOverride)}
        title="Revoke Permission Override?"
        message={`Remove the ${deletingOverride?.overrideType?.toUpperCase() ?? ''} override for "${deletingOverride?.permissionKey ?? ''}"?`}
        confirmLabel="Remove Override"
        destructive
        loading={isDeletingOverride}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingOverride(null)}
      />
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    gap: 8,
  },
  lookupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lookupInput: {
    flex: 1,
  },
  staffTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  staffInfo: {
    flex: 1,
  },
  staffNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  listStack: {
    marginTop: 4,
    gap: 8,
  },
  overrideCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  overrideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  overrideBadges: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  effectiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  effectiveLeft: {
    flex: 1,
  },
  effectiveBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
