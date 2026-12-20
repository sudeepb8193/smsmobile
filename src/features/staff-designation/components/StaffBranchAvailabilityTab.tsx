import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Building2,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSDropdown } from '@/components/forms';
import { SMSEmptyState } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import { BranchOverrideModal } from './modals/BranchOverrideModal';
import type {
  AssignedBranchOption,
  BranchAvailabilityMatrixRow,
  BranchAvailabilitySlot,
  SetBranchOverridePayload,
} from '../types';

export interface StaffBranchAvailabilityTabProps {
  assignedBranches: AssignedBranchOption[];
  matrix: BranchAvailabilityMatrixRow[];
  branchId?: string | null;
  onSetOverride: (
    staffServiceId: string,
    payload: SetBranchOverridePayload,
  ) => Promise<void>;
  onRemoveOverride: (staffServiceId: string, branchId: string) => Promise<void>;
  loading?: boolean;
  readOnly?: boolean;
}

export function StaffBranchAvailabilityTab({
  assignedBranches = [],
  matrix = [],
  branchId,
  onSetOverride,
  onRemoveOverride,
  readOnly = false,
}: StaffBranchAvailabilityTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(branchId);

  const [selectedBranchId, setSelectedBranchId] = useState('ALL');
  const [modalContext, setModalContext] = useState<{
    staffServiceId: string;
    serviceName: string;
    branch: AssignedBranchOption;
    currentAvailability: BranchAvailabilitySlot;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const canCreateOverride = !readOnly && can('staff_service_branch.create');
  const canDeleteOverride = !readOnly && can('staff_service_branch.delete');

  const totalExceptions = useMemo(
    () => matrix.reduce((acc, row) => acc + (row.exceptionsCount || 0), 0),
    [matrix],
  );

  const branchFilterOptions = useMemo(
    () => [
      { value: 'ALL', label: 'All Assigned Branches' },
      ...assignedBranches.map((b) => ({
        value: b.id,
        label: `${b.name}${b.isHomeBranch ? ' (Home)' : ''}`,
      })),
    ],
    [assignedBranches],
  );

  const handleSaveOverride = async (payload: SetBranchOverridePayload) => {
    if (!modalContext) return;
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onSetOverride(modalContext.staffServiceId, payload);
      setModalContext(null);
    } catch (err) {
      setErrorMsg(
        isSmsApiError(err) ? err.message : 'Failed to update branch exception',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveOverride = async (
    staffServiceId: string,
    targetBranchId: string,
  ) => {
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onRemoveOverride(staffServiceId, targetBranchId);
    } catch (err) {
      setErrorMsg(
        isSmsApiError(err) ? err.message : 'Failed to restore default availability',
      );
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerBlock}>
        <View style={styles.titleRow}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.md,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            Branch-Wise Service Availability
          </Text>
          <SMSBadge
            label={`${totalExceptions} Exception${totalExceptions === 1 ? '' : 's'}`}
            variant={totalExceptions > 0 ? 'warning' : 'primary'}
            size="sm"
          />
        </View>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            marginTop: 2,
          }}
        >
          Exception-based availability rules. By default, services are available at all assigned branches.
        </Text>
      </View>

      {errorMsg ? (
        <View
          style={[
            styles.errorBox,
            {
              backgroundColor: theme.colors.dangerSoft,
              borderColor: theme.colors.danger,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Text style={{ color: theme.colors.danger, fontSize: theme.typography.fontSizes.xs }}>
            {errorMsg}
          </Text>
        </View>
      ) : null}

      <SMSCard style={styles.branchesCard}>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.xs,
            fontWeight: theme.typography.fontWeights.bold,
          }}
        >
          Assigned Workplace Branches ({assignedBranches.length})
        </Text>
        <View style={styles.branchPills}>
          {assignedBranches.map((b) => (
            <SMSBadge
              key={b.id}
              label={`${b.name}${b.isHomeBranch ? ' (Home)' : ''}`}
              variant={b.isHomeBranch ? 'primary' : 'neutral'}
              size="sm"
            />
          ))}
        </View>
        {assignedBranches.length > 1 ? (
          <SMSDropdown
            testID="branch-availability-filter"
            label="Filter Branch"
            options={branchFilterOptions}
            value={selectedBranchId}
            onChange={setSelectedBranchId}
          />
        ) : null}
      </SMSCard>

      {matrix.length > 0 ? (
        <View style={styles.list}>
          {matrix.map((row) => (
            <SMSCard
              key={row.staffServiceId}
              testID={`branch-matrix-card-${row.staffServiceId}`}
              style={styles.matrixCard}
            >
              <View
                style={[
                  styles.matrixHeader,
                  { borderBottomColor: theme.colors.borderSubtle },
                ]}
              >
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.bold,
                    flex: 1,
                  }}
                >
                  {row.serviceName}
                </Text>
                {row.exceptionsCount > 0 ? (
                  <SMSBadge
                    label={`${row.exceptionsCount} limitation`}
                    variant="warning"
                    size="sm"
                  />
                ) : (
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    All assigned branches
                  </Text>
                )}
              </View>

              <View style={styles.slotsList}>
                {row.branchAvailability
                  .filter(
                    (b) =>
                      selectedBranchId === 'ALL' || b.branchId === selectedBranchId,
                  )
                  .map((slot) => (
                    <View
                      key={slot.branchId}
                      style={[
                        styles.slotBox,
                        {
                          backgroundColor: slot.isAvailable
                            ? theme.colors.successSoft
                            : theme.colors.dangerSoft,
                          borderColor: slot.isAvailable
                            ? theme.colors.success
                            : theme.colors.danger,
                          borderRadius: theme.radius.md,
                        },
                      ]}
                    >
                      <View style={styles.slotTop}>
                        <View style={styles.slotBranchInfo}>
                          <Building2 size={13} color={theme.colors.textMuted} />
                          <Text
                            style={{
                              color: theme.colors.textPrimary,
                              fontSize: theme.typography.fontSizes.xs,
                              fontWeight: theme.typography.fontWeights.bold,
                            }}
                          >
                            {slot.branchName}
                          </Text>
                          {slot.isHomeBranch ? (
                            <SMSBadge label="Home" variant="primary" size="sm" />
                          ) : null}
                        </View>
                      </View>

                      <View style={styles.slotStatusRow}>
                        {slot.isAvailable ? (
                          <>
                            <CheckCircle2 size={13} color={theme.colors.success} />
                            <Text
                              style={{
                                color: theme.colors.success,
                                fontSize: 11,
                                fontWeight: theme.typography.fontWeights.bold,
                              }}
                            >
                              Available {slot.isOverride ? '(Override)' : '(Inherited)'}
                            </Text>
                          </>
                        ) : (
                          <>
                            <XCircle size={13} color={theme.colors.danger} />
                            <Text
                              style={{
                                color: theme.colors.danger,
                                fontSize: 11,
                                fontWeight: theme.typography.fontWeights.bold,
                              }}
                            >
                              Unavailable (Exception)
                            </Text>
                          </>
                        )}
                      </View>

                      {slot.reason ? (
                        <Text
                          style={{
                            color: theme.colors.textMuted,
                            fontSize: 11,
                            fontStyle: 'italic',
                          }}
                        >
                          “{slot.reason}”
                        </Text>
                      ) : null}

                      <View style={styles.slotActions}>
                        {slot.isOverride && canDeleteOverride ? (
                          <SMSButton
                            testID={`restore-branch-default-${row.staffServiceId}-${slot.branchId}`}
                            title="Restore Default"
                            variant="ghost"
                            size="sm"
                            leftIcon={
                              <RotateCcw size={12} color={theme.colors.primary} />
                            }
                            disabled={actionLoading}
                            onPress={() =>
                              void handleRemoveOverride(
                                row.staffServiceId,
                                slot.branchId,
                              )
                            }
                          />
                        ) : null}
                        {!slot.isOverride && canCreateOverride ? (
                          <SMSButton
                            testID={`set-branch-unavailable-${row.staffServiceId}-${slot.branchId}`}
                            title="Set Unavailable"
                            variant="outline"
                            size="sm"
                            disabled={actionLoading}
                            onPress={() =>
                              setModalContext({
                                staffServiceId: row.staffServiceId,
                                serviceName: row.serviceName,
                                branch: {
                                  id: slot.branchId,
                                  name: slot.branchName,
                                  code: slot.branchCode,
                                  isHomeBranch: slot.isHomeBranch,
                                },
                                currentAvailability: slot,
                              })
                            }
                          />
                        ) : null}
                      </View>
                    </View>
                  ))}
              </View>
            </SMSCard>
          ))}
        </View>
      ) : (
        <SMSEmptyState
          icon={<Building2 size={28} color={theme.colors.primary} />}
          title="No Services to Configure"
          description="Assign services to this employee in the Services tab first before configuring branch availability exceptions."
        />
      )}

      <BranchOverrideModal
        visible={Boolean(modalContext)}
        onClose={() => setModalContext(null)}
        onSave={handleSaveOverride}
        serviceName={modalContext?.serviceName ?? ''}
        branch={modalContext?.branch ?? null}
        currentAvailability={modalContext?.currentAvailability ?? null}
        loading={actionLoading}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  headerBlock: { gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  errorBox: { padding: 10, borderWidth: 1 },
  branchesCard: { gap: 10 },
  branchPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  list: { gap: 12 },
  matrixCard: { gap: 10 },
  matrixHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderBottomWidth: 1,
    paddingBottom: 8,
  },
  slotsList: { gap: 8 },
  slotBox: { borderWidth: 1, padding: 10, gap: 6 },
  slotTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  slotBranchInfo: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  slotStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  slotActions: { flexDirection: 'row', justifyContent: 'flex-end' },
});
