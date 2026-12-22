import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  CheckCircle2,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSCheckbox,
  SMSSwitch,
} from '@/components/ui';
import {
  useBranchAvailabilityQuery,
  useServiceMutations,
} from '../../hooks/useServices';
import type {
  BranchAvailabilityResponse,
  StaffImpactWarning,
} from '../../types';

export interface BranchAvailabilityTabProps {
  serviceId: string;
  organizationId?: string | null;
  activeBranchId?: string | null;
  activeBranchName?: string | null;
  canEdit: boolean;
}

function BranchAvailabilityEditor({
  serviceId,
  data,
  activeBranchId,
  activeBranchName,
  canEdit,
  onSave,
  isSaving,
}: {
  serviceId: string;
  data: BranchAvailabilityResponse;
  activeBranchId?: string | null;
  activeBranchName?: string | null;
  canEdit: boolean;
  onSave: (payload: {
    serviceId: string;
    dto: { availableEverywhere: boolean; availableBranchIds?: string[] };
  }) => Promise<{ staffImpactWarnings?: StaffImpactWarning[] }>;
  isSaving: boolean;
}) {
  const theme = useSmsTheme();
  const { showToast } = useToast();

  const branches = data.branches ?? [];

  const [availableEverywhere, setAvailableEverywhere] = useState(() =>
    Boolean(data.availableEverywhere),
  );
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>(() =>
    branches.filter((b) => b.isAvailable).map((b) => b.branchId),
  );
  const [impactWarnings, setImpactWarnings] = useState<StaffImpactWarning[]>([]);

  const handleToggleEverywhere = (val: boolean) => {
    setAvailableEverywhere(val);
    if (val) {
      setSelectedBranchIds(branches.map((b) => b.branchId));
    }
  };

  const handleToggleBranch = (branchId: string) => {
    setSelectedBranchIds((prev) =>
      prev.includes(branchId)
        ? prev.filter((id) => id !== branchId)
        : [...prev, branchId],
    );
  };

  const handleSave = async () => {
    if (!availableEverywhere && selectedBranchIds.length === 0) {
      showToast({
        message:
          'A service must be available in at least one branch. To stop offering it everywhere, discontinue the service instead.',
        variant: 'error',
      });
      return;
    }

    try {
      const res = await onSave({
        serviceId,
        dto: {
          availableEverywhere,
          availableBranchIds: availableEverywhere ? undefined : selectedBranchIds,
        },
      });
      setImpactWarnings(res?.staffImpactWarnings ?? []);
    } catch {
      // Toast handled in mutation
    }
  };

  const isAvailableAtActiveBranch =
    !activeBranchId ||
    availableEverywhere ||
    selectedBranchIds.includes(activeBranchId);

  return (
    <View testID="service-availability-tab" style={styles.container}>
      <SMSCard variant="elevated" style={styles.card}>
        <Text
          style={{
            color: theme.colors.primary,
            fontSize: theme.typography.fontSizes.xs,
            fontWeight: theme.typography.fontWeights.bold,
            textTransform: 'uppercase',
          }}
        >
          Branch Scoping & Availability
        </Text>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.lg,
            fontWeight: theme.typography.fontWeights.bold,
          }}
        >
          Service Location Availability
        </Text>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            lineHeight: 17,
          }}
        >
          Control which salon branches offer this service. By default, services are offered at all organization locations unless explicitly restricted.
        </Text>

        {activeBranchName ? (
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isAvailableAtActiveBranch
                  ? theme.colors.successSoft
                  : theme.colors.warningSoft,
                borderColor: isAvailableAtActiveBranch
                  ? theme.colors.success
                  : theme.colors.warning,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            {isAvailableAtActiveBranch ? (
              <CheckCircle2 size={15} color={theme.colors.success} />
            ) : (
              <AlertTriangle size={15} color={theme.colors.warning} />
            )}
            <Text
              style={{
                flex: 1,
                color: isAvailableAtActiveBranch
                  ? theme.colors.success
                  : theme.colors.warning,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.medium,
              }}
            >
              {isAvailableAtActiveBranch
                ? `Currently Available at ${activeBranchName}`
                : `Currently Hidden at ${activeBranchName} (Not in selected branches)`}
            </Text>
          </View>
        ) : null}
      </SMSCard>

      {impactWarnings.length > 0 ? (
        <View
          testID="availability-impact-warnings"
          style={[
            styles.warningBanner,
            {
              backgroundColor: theme.colors.warningSoft,
              borderColor: theme.colors.warning,
              borderRadius: theme.radius.xl,
            },
          ]}
        >
          <View style={styles.warningTitleRow}>
            <AlertTriangle size={16} color={theme.colors.warning} />
            <Text
              style={{
                color: theme.colors.warning,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Staff Assignment Impact Warning ({impactWarnings.length})
            </Text>
          </View>
          <Text
            style={{
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSizes.xs,
              lineHeight: 17,
            }}
          >
            The following stylists are assigned to perform this service at excluded branches. Assignments are preserved, but customers cannot book this service there:
          </Text>
          {impactWarnings.map((w, idx) => (
            <Text
              key={`${w.staffName}-${idx}`}
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontFamily: 'monospace',
              }}
            >
              • {w.staffName} at {w.branchName}
            </Text>
          ))}
        </View>
      ) : null}

      <SMSCard variant="elevated" style={styles.card}>
        <View
          style={[
            styles.toggleBox,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <SMSSwitch
            testID="availability-everywhere-switch"
            label="Available Everywhere"
            description="Offer this service across all current and future organization branches automatically"
            value={availableEverywhere}
            disabled={!canEdit}
            onValueChange={handleToggleEverywhere}
          />
        </View>

        <View style={styles.branchListSection}>
          <View style={styles.rowBetween}>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
                textTransform: 'uppercase',
                flex: 1,
              }}
            >
              {availableEverywhere
                ? `Included Locations (All ${branches.length})`
                : `Permitted Locations (${selectedBranchIds.length} of ${branches.length})`}
            </Text>
            {!availableEverywhere && canEdit ? (
              <View style={styles.bulkSelectBtns}>
                <SMSButton
                  testID="availability-select-all-btn"
                  title="Select All"
                  variant="ghost"
                  size="sm"
                  onPress={() =>
                    setSelectedBranchIds(branches.map((b) => b.branchId))
                  }
                />
                <SMSButton
                  testID="availability-deselect-all-btn"
                  title="Clear"
                  variant="ghost"
                  size="sm"
                  onPress={() => setSelectedBranchIds([])}
                />
              </View>
            ) : null}
          </View>

          {availableEverywhere ? (
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 11,
                lineHeight: 16,
              }}
            >
              Offered at all organization branches automatically. Turn off &quot;Available Everywhere&quot; above to restrict specific branches.
            </Text>
          ) : null}

          {branches.length === 0 ? (
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                textAlign: 'center',
                paddingVertical: 12,
              }}
            >
              No branches found for this organization.
            </Text>
          ) : (
            <View style={styles.branchesStack}>
              {branches.map((branch) => {
                const isChecked = availableEverywhere
                  ? true
                  : selectedBranchIds.includes(branch.branchId);
                const staffNames = (branch.assignedStaff ?? [])
                  .map((s) => s.displayName)
                  .filter(Boolean)
                  .join(', ');
                const metaParts = [
                  branch.code || null,
                  branch.assignedStaffCount > 0
                    ? staffNames
                      ? `${branch.assignedStaffCount} stylist(s): ${staffNames}`
                      : `${branch.assignedStaffCount} stylist(s) assigned`
                    : null,
                ].filter(Boolean);

                return (
                  <View
                    key={branch.branchId}
                    testID={`availability-branch-card-${branch.branchId}`}
                    style={[
                      styles.branchCheckCard,
                      {
                        backgroundColor: isChecked
                          ? theme.colors.primarySoft
                          : theme.colors.background,
                        borderColor: isChecked
                          ? theme.colors.primaryBorder
                          : theme.colors.border,
                        borderRadius: theme.radius.lg,
                      },
                    ]}
                  >
                    <SMSCheckbox
                      testID={`availability-branch-check-${branch.branchId}`}
                      style={styles.checkboxFlex}
                      checked={isChecked}
                      disabled={!canEdit || availableEverywhere}
                      label={branch.name}
                      description={
                        metaParts.length > 0 ? metaParts.join(' • ') : undefined
                      }
                      onChange={() => handleToggleBranch(branch.branchId)}
                    />
                    <View style={styles.branchRightMeta}>
                      {branch.branchId === activeBranchId ? (
                        <SMSBadge label="Active" variant="primary" size="sm" />
                      ) : null}
                      {branch.assignedStaffCount > 0 ? (
                        <View style={styles.staffCountRow}>
                          <Users size={11} color={theme.colors.info} />
                          <Text style={{ color: theme.colors.info, fontSize: 10 }}>
                            {branch.assignedStaffCount}
                          </Text>
                        </View>
                      ) : null}
                      <SMSBadge
                        label={branch.status}
                        variant={branch.status === 'active' ? 'success' : 'warning'}
                        size="sm"
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {canEdit ? (
          <SMSButton
            testID="availability-save-btn"
            title="Save Availability Configuration"
            variant="primary"
            loading={isSaving}
            onPress={() => void handleSave()}
          />
        ) : null}
      </SMSCard>
    </View>
  );
}

export function BranchAvailabilityTab({
  serviceId,
  organizationId,
  activeBranchId,
  activeBranchName,
  canEdit,
}: BranchAvailabilityTabProps) {
  const { data, isLoading, isError, error, refetch } =
    useBranchAvailabilityQuery(serviceId, organizationId);
  const mutations = useServiceMutations(organizationId);

  if (isLoading) {
    return <SMSLoading label="Loading branch availability..." />;
  }

  if (isError || !data) {
    const normalized = normalizeApiError(error);
    return (
      <SMSErrorState
        title="Unable to Load Availability"
        message={
          normalized.message ||
          'Could not retrieve branch availability for this service.'
        }
        errorCode={normalized.code}
        retryLabel="Retry"
        onRetry={() => void refetch()}
      />
    );
  }

  const syncKey = `${serviceId}-${data.availableEverywhere}-${(data.branches ?? [])
    .map((b) => `${b.branchId}:${b.isAvailable}`)
    .join(',')}`;

  return (
    <BranchAvailabilityEditor
      key={syncKey}
      serviceId={serviceId}
      data={data}
      activeBranchId={activeBranchId}
      activeBranchName={activeBranchName}
      canEdit={canEdit}
      onSave={mutations.updateBranchAvailability.mutateAsync}
      isSaving={mutations.updateBranchAvailability.isPending}
    />
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  card: { gap: 12 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderWidth: 1,
  },
  warningBanner: { padding: 14, borderWidth: 1, gap: 8 },
  warningTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  toggleBox: { padding: 12, borderWidth: 1 },
  branchListSection: { gap: 10 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bulkSelectBtns: { flexDirection: 'row', gap: 4 },
  branchesStack: { gap: 10 },
  branchCheckCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 12,
    borderWidth: 1,
  },
  checkboxFlex: {
    flex: 1,
    minWidth: 0,
  },
  branchRightMeta: {
    alignItems: 'flex-end',
    gap: 4,
  },
  staffCountRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
});
