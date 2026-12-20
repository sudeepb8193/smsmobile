import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import {
  Calendar,
  Download,
  Edit2,
  Percent,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission, useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
} from '@/components/ui';
import { CommissionOverrideModal } from './modals/CommissionOverrideModal';
import type {
  CommissionOverrideItem,
  CreateOrUpdateCommissionOverridePayload,
  ResolvedCommissionServiceItem,
} from '../types';

function getOverrideStatus(
  ov: CommissionOverrideItem,
): { label: string; variant: 'success' | 'warning' | 'neutral' } {
  const todayStr = new Date().toISOString().split('T')[0] ?? '';
  const from = new Date(ov.effectiveFrom).toISOString().split('T')[0] ?? '';
  const to = ov.effectiveTo
    ? new Date(ov.effectiveTo).toISOString().split('T')[0] ?? null
    : null;

  if (from > todayStr) return { label: 'Scheduled (Future)', variant: 'warning' };
  if (to && to < todayStr) return { label: 'Expired', variant: 'neutral' };
  return { label: 'Active', variant: 'success' };
}

export interface StaffCommissionRatesTabProps {
  staffId: string;
  isCommissionEligible: boolean;
  overrides: CommissionOverrideItem[];
  resolvedServices: ResolvedCommissionServiceItem[];
  branchId?: string | null;
  onSetEligibility: (isEligible: boolean) => Promise<void>;
  onCreateOverride: (payload: CreateOrUpdateCommissionOverridePayload) => Promise<void>;
  onUpdateOverride: (
    overrideId: string,
    payload: CreateOrUpdateCommissionOverridePayload,
  ) => Promise<void>;
  onDeleteOverride: (overrideId: string) => Promise<void>;
  loading?: boolean;
  readOnly?: boolean;
}

export function StaffCommissionRatesTab({
  staffId,
  isCommissionEligible = true,
  overrides = [],
  resolvedServices = [],
  branchId,
  onSetEligibility,
  onCreateOverride,
  onUpdateOverride,
  onDeleteOverride,
  loading = false,
  readOnly = false,
}: StaffCommissionRatesTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(branchId);
  const { showToast } = useToast();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editing, setEditing] = useState<CommissionOverrideItem | null>(null);
  const [deleting, setDeleting] = useState<CommissionOverrideItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const canManage = !readOnly && can('staff_commission.manage');
  const canCreate = !readOnly && can('staff_commission.create');
  const canUpdate = !readOnly && can('staff_commission.update');
  const canDelete = !readOnly && can('staff_commission.delete');
  const canExport = !readOnly && can('staff_commission.export');

  const handleExportCsv = async () => {
    const headers = [
      'Scope',
      'Service Name',
      'Commission Type',
      'Value',
      'Effective From',
      'Effective To',
      'Status',
    ];
    const rows = overrides.map((ov) => {
      const status = getOverrideStatus(ov).label;
      const scope = ov.serviceId ? 'Service Specific' : 'Staff Wide';
      const svcName = ov.service?.name ?? 'All Services';
      const val =
        ov.commissionType === 'percentage'
          ? `${ov.commissionValue}%`
          : `₹${ov.commissionValue}`;
      const fromStr = ov.effectiveFrom
        ? new Date(ov.effectiveFrom).toISOString().split('T')[0] ?? ''
        : '';
      const toStr = ov.effectiveTo
        ? new Date(ov.effectiveTo).toISOString().split('T')[0] ?? 'Indefinite'
        : 'Indefinite';
      return [scope, svcName, ov.commissionType, val, fromStr, toStr, status]
        .map((cell) => `"${cell}"`)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    try {
      await Share.share({
        title: `Commission Schedule (${staffId})`,
        message: csv,
      });
    } catch {
      showToast({
        variant: 'info',
        message: 'Prepared commission CSV schedule.',
      });
    }
  };

  const handleToggleEligibility = async () => {
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onSetEligibility(!isCommissionEligible);
    } catch (err) {
      setErrorMsg(
        isSmsApiError(err) ? err.message : 'Failed to update commission eligibility',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreate = async (payload: CreateOrUpdateCommissionOverridePayload) => {
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onCreateOverride(payload);
      setIsAddOpen(false);
    } catch (err) {
      setErrorMsg(
        isSmsApiError(err) ? err.message : 'Failed to create commission override',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdate = async (payload: CreateOrUpdateCommissionOverridePayload) => {
    if (!editing) return;
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onUpdateOverride(editing.id, payload);
      setEditing(null);
    } catch (err) {
      setErrorMsg(isSmsApiError(err) ? err.message : 'Failed to update override');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onDeleteOverride(deleting.id);
      setDeleting(null);
    } catch (err) {
      setErrorMsg(isSmsApiError(err) ? err.message : 'Failed to delete override');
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
            Commission Eligibility & Rate Overrides
          </Text>
          <SMSBadge
            label={isCommissionEligible ? 'Eligible' : 'Not Eligible'}
            variant={isCommissionEligible ? 'success' : 'danger'}
            size="sm"
          />
        </View>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
          }}
        >
          Configure commission qualification, staff-wide defaults, and service-specific rates.
        </Text>
      </View>

      <View style={styles.topActions}>
        {canExport && overrides.length > 0 ? (
          <SMSButton
            testID="export-commission-csv-btn"
            title="Export CSV"
            variant="outline"
            size="sm"
            leftIcon={<Download size={14} color={theme.colors.textPrimary} />}
            onPress={() => void handleExportCsv()}
          />
        ) : null}
        {canCreate && isCommissionEligible ? (
          <SMSButton
            testID="add-commission-override-btn"
            title="Add Rate Override"
            variant="primary"
            size="sm"
            leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
            disabled={loading || actionLoading}
            onPress={() => setIsAddOpen(true)}
          />
        ) : null}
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

      <SMSCard testID="commission-eligibility-card" style={styles.eligibilityCard}>
        <View style={styles.eligRow}>
          <View
            style={[
              styles.eligIcon,
              {
                backgroundColor: isCommissionEligible
                  ? theme.colors.successSoft
                  : theme.colors.dangerSoft,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            {isCommissionEligible ? (
              <Percent size={18} color={theme.colors.success} />
            ) : (
              <XCircle size={18} color={theme.colors.danger} />
            )}
          </View>
          <View style={styles.eligText}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {isCommissionEligible
                ? 'Eligible for Commission Payouts'
                : 'Excluded from Commission'}
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                marginTop: 2,
              }}
            >
              {isCommissionEligible
                ? 'Earns commission according to staff overrides or service-specific rates.'
                : 'Disabling eligibility pauses commission calculations while preserving saved overrides.'}
            </Text>
          </View>
        </View>

        {canManage ? (
          <SMSButton
            testID="toggle-commission-eligibility-btn"
            title={
              isCommissionEligible
                ? 'Mark as Not Eligible'
                : 'Enable Commission Eligibility'
            }
            variant={isCommissionEligible ? 'outline' : 'primary'}
            size="sm"
            loading={actionLoading}
            onPress={() => void handleToggleEligibility()}
          />
        ) : null}
      </SMSCard>

      {!isCommissionEligible ? (
        <SMSCard testID="commission-ineligible-banner" style={styles.ineligibleCard}>
          <XCircle size={24} color={theme.colors.danger} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
              textAlign: 'center',
            }}
          >
            Employee is Marked as Commission-Ineligible
          </Text>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
              textAlign: 'center',
              lineHeight: 18,
            }}
          >
            Historical and future overrides remain safely stored and will reactivate if eligibility is restored.
          </Text>
        </SMSCard>
      ) : (
        <>
          <View style={styles.sectionBlock}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Live Resolved Rates per Assigned Service
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Precedence: Service Override → Staff-Wide Override → Organization Default.
            </Text>

            {resolvedServices.length > 0 ? (
              <View style={styles.list}>
                {resolvedServices.map((res) => (
                  <SMSCard
                    key={res.serviceId}
                    testID={`resolved-commission-card-${res.serviceId}`}
                    style={styles.resolvedCard}
                  >
                    <View style={styles.resolvedTop}>
                      <View style={styles.resolvedNameWrap}>
                        <Text
                          style={{
                            color: theme.colors.textPrimary,
                            fontSize: theme.typography.fontSizes.sm,
                            fontWeight: theme.typography.fontWeights.bold,
                          }}
                        >
                          {res.serviceName}
                        </Text>
                        <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                          {res.categoryName || 'General'}
                        </Text>
                      </View>
                      <Text
                        style={{
                          color: theme.colors.primary,
                          fontSize: theme.typography.fontSizes.md,
                          fontWeight: theme.typography.fontWeights.bold,
                        }}
                      >
                        {res.effectiveValue}
                        {res.effectiveType === 'percentage' ? '%' : ' ₹'}
                      </Text>
                    </View>

                    <View style={styles.resolvedBottom}>
                      <SMSBadge
                        label={res.sourceLabel}
                        variant={
                          res.source === 'service_override'
                            ? 'gold'
                            : res.source === 'staff_override'
                              ? 'primary'
                              : 'neutral'
                        }
                        size="sm"
                      />
                      <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                        {res.effectiveFrom
                          ? `${new Date(res.effectiveFrom).toLocaleDateString()}${
                              res.effectiveTo
                                ? ` → ${new Date(res.effectiveTo).toLocaleDateString()}`
                                : ' (Ongoing)'
                            }`
                          : 'Catalog default'}
                      </Text>
                    </View>
                  </SMSCard>
                ))}
              </View>
            ) : (
              <SMSCard>
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                    textAlign: 'center',
                  }}
                >
                  Assign services in the Services tab to view live resolved commission rates.
                </Text>
              </SMSCard>
            )}
          </View>

          <View
            style={[
              styles.sectionBlock,
              { borderTopColor: theme.colors.borderSubtle, borderTopWidth: 1, paddingTop: 12 },
            ]}
          >
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Configured Overrides & Scheduled Rates ({overrides.length})
            </Text>

            {overrides.length > 0 ? (
              <View style={styles.list}>
                {overrides.map((ov) => {
                  const status = getOverrideStatus(ov);
                  const isStaffWide = !ov.serviceId;
                  return (
                    <SMSCard
                      key={ov.id}
                      testID={`commission-override-card-${ov.id}`}
                      style={styles.overrideCard}
                    >
                      <View style={styles.overrideTop}>
                        <View style={styles.overrideTitleWrap}>
                          <Text
                            style={{
                              color: theme.colors.textPrimary,
                              fontSize: theme.typography.fontSizes.sm,
                              fontWeight: theme.typography.fontWeights.bold,
                            }}
                          >
                            {isStaffWide
                              ? 'Staff-Wide Default Override'
                              : `Service Override: ${ov.service?.name ?? ''}`}
                          </Text>
                          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                            {isStaffWide
                              ? 'Applies to all eligible services'
                              : 'Specific service override'}
                          </Text>
                        </View>
                        <SMSBadge
                          label={status.label}
                          variant={status.variant}
                          size="sm"
                        />
                      </View>

                      <View style={styles.valueRow}>
                        <Text
                          style={{
                            color: theme.colors.primary,
                            fontSize: theme.typography.fontSizes.lg,
                            fontWeight: theme.typography.fontWeights.bold,
                          }}
                        >
                          {ov.commissionValue}
                          {ov.commissionType === 'percentage' ? '%' : ' ₹'}
                        </Text>
                        <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                          (
                          {ov.commissionType === 'percentage'
                            ? 'Percentage'
                            : 'Fixed Flat Amount'}
                          )
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.dateBox,
                          {
                            backgroundColor: theme.colors.cardHover,
                            borderColor: theme.colors.borderSubtle,
                            borderRadius: theme.radius.md,
                          },
                        ]}
                      >
                        <Calendar size={13} color={theme.colors.textMuted} />
                        <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                          From {new Date(ov.effectiveFrom).toLocaleDateString()}{' '}
                          {ov.effectiveTo
                            ? `to ${new Date(ov.effectiveTo).toLocaleDateString()}`
                            : '(Ongoing)'}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.cardFooter,
                          { borderTopColor: theme.colors.borderSubtle },
                        ]}
                      >
                        {canUpdate ? (
                          <SMSButton
                            testID={`edit-commission-override-${ov.id}`}
                            title="Edit"
                            variant="ghost"
                            size="sm"
                            leftIcon={
                              <Edit2 size={13} color={theme.colors.textSecondary} />
                            }
                            onPress={() => setEditing(ov)}
                          />
                        ) : null}
                        {canDelete ? (
                          <SMSButton
                            testID={`delete-commission-override-${ov.id}`}
                            title="Remove"
                            variant="ghost"
                            size="sm"
                            leftIcon={<Trash2 size={13} color={theme.colors.danger} />}
                            onPress={() => setDeleting(ov)}
                          />
                        ) : null}
                      </View>
                    </SMSCard>
                  );
                })}
              </View>
            ) : (
              <SMSCard>
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                    textAlign: 'center',
                  }}
                >
                  No custom commission overrides configured. Organization default (10%) applies.
                </Text>
              </SMSCard>
            )}
          </View>
        </>
      )}

      <CommissionOverrideModal
        visible={isAddOpen || Boolean(editing)}
        onClose={() => {
          setIsAddOpen(false);
          setEditing(null);
        }}
        onSave={editing ? handleUpdate : handleCreate}
        assignedServices={resolvedServices}
        initialData={editing}
        loading={actionLoading}
      />

      <SMSConfirmationDialog
        visible={Boolean(deleting)}
        title="Remove Commission Override"
        message="Are you sure you want to remove this commission override? The employee will revert to the organization default or staff-wide rate."
        confirmLabel="Remove Override"
        destructive
        loading={actionLoading}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  headerBlock: { gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  topActions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  errorBox: { padding: 10, borderWidth: 1 },
  eligibilityCard: { gap: 12 },
  eligRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  eligIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  eligText: { flex: 1 },
  ineligibleCard: { alignItems: 'center', gap: 8, paddingVertical: 20 },
  sectionBlock: { gap: 8 },
  list: { gap: 10 },
  resolvedCard: { gap: 8 },
  resolvedTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resolvedNameWrap: { flex: 1, gap: 2 },
  resolvedBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  overrideCard: { gap: 10 },
  overrideTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  overrideTitleWrap: { flex: 1, gap: 2 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  dateBox: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, padding: 8 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    borderTopWidth: 1,
    paddingTop: 8,
  },
});
