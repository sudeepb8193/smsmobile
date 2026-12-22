import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Calendar,
  Clock,
  Edit2,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import { SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
  SMSInput,
  SMSModal,
} from '@/components/ui';
import {
  useBranchPricingQuery,
  useServiceMutations,
} from '../../hooks/useServices';
import type { BranchPricingSummary, BulkPriceAdjustmentResponse } from '../../types';
import {
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  sanitizeSignedDecimalInput,
  validateBulkPercentage,
  validateDuration,
  validatePrice,
} from '../../utils/serviceValidation';

export interface PricingTabProps {
  serviceId: string;
  organizationId?: string | null;
  activeBranchId?: string | null;
  canEdit: boolean;
}

function toIsoDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoDate(raw?: string | null): Date | null {
  if (!raw) return null;
  const datePart = raw.split('T')[0];
  if (!datePart) return null;
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function PricingTab({
  serviceId,
  organizationId,
  activeBranchId,
  canEdit,
}: PricingTabProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();

  const { data, isLoading } = useBranchPricingQuery(serviceId, organizationId);
  const mutations = useServiceMutations(organizationId);

  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [editingOverrideId, setEditingOverrideId] = useState<string | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState(activeBranchId ?? '');
  const [priceAmount, setPriceAmount] = useState('');
  const [durationOverrideMinutes, setDurationOverrideMinutes] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState<Date>(() => new Date());
  const [effectiveTo, setEffectiveTo] = useState<Date | null>(null);

  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkPercent, setBulkPercent] = useState('5');
  const [bulkEffectiveFrom, setBulkEffectiveFrom] = useState<Date>(() => new Date());
  const [bulkPreview, setBulkPreview] = useState<BulkPriceAdjustmentResponse | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);

  const [deletingOverrideId, setDeletingOverrideId] = useState<string | null>(null);

  const basePrice = data?.service ? Number(data.service.basePriceAmount) : 0;
  const branchSummaries = data?.branchPricingSummary ?? [];

  const handleOpenAddOverride = (branchId = '') => {
    setEditingOverrideId(null);
    setSelectedBranchId(branchId || activeBranchId || branchSummaries[0]?.branchId || '');
    setPriceAmount(String(basePrice || ''));
    setDurationOverrideMinutes('');
    setEffectiveFrom(new Date());
    setEffectiveTo(null);
    setIsOverrideModalOpen(true);
  };

  const handleOpenEditOverride = (summary: BranchPricingSummary) => {
    const override =
      summary.activeOverride ||
      summary.futureOverride ||
      summary.allOverrides[0];
    if (!override) return;

    setEditingOverrideId(override.id);
    setSelectedBranchId(summary.branchId);
    setPriceAmount(String(override.priceAmount));
    setDurationOverrideMinutes(
      override.durationOverrideMinutes
        ? String(override.durationOverrideMinutes)
        : '',
    );
    setEffectiveFrom(parseIsoDate(override.effectiveFrom) ?? new Date());
    setEffectiveTo(parseIsoDate(override.effectiveTo));
    setIsOverrideModalOpen(true);
  };

  const handleSaveOverride = async () => {
    if (!editingOverrideId && !selectedBranchId) {
      showToast({ message: 'Please select a branch location', variant: 'error' });
      return;
    }

    const priceErr = validatePrice(priceAmount, 'Override price');
    if (priceErr) {
      showToast({ message: priceErr, variant: 'error' });
      return;
    }

    const durErr = validateDuration(durationOverrideMinutes, {
      required: false,
      label: 'Duration override',
    });
    if (durErr) {
      showToast({ message: durErr, variant: 'error' });
      return;
    }

    try {
      const fromStr = toIsoDateString(effectiveFrom);
      const toStr = effectiveTo ? toIsoDateString(effectiveTo) : null;
      const durNum = durationOverrideMinutes
        ? Number(durationOverrideMinutes)
        : null;

      if (editingOverrideId) {
        await mutations.updateBranchPricing.mutateAsync({
          serviceId,
          overrideId: editingOverrideId,
          dto: {
            priceAmount: Number(priceAmount),
            durationOverrideMinutes: durNum,
            effectiveFrom: fromStr,
            effectiveTo: toStr,
          },
        });
      } else {
        await mutations.createBranchPricing.mutateAsync({
          serviceId,
          dto: {
            branchId: selectedBranchId,
            priceAmount: Number(priceAmount),
            durationOverrideMinutes: durNum,
            effectiveFrom: fromStr,
            effectiveTo: toStr,
          },
        });
      }
      setIsOverrideModalOpen(false);
    } catch {
      // Toast handled in mutation
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingOverrideId) return;
    try {
      await mutations.deleteBranchPricing.mutateAsync({
        serviceId,
        overrideId: deletingOverrideId,
      });
      setDeletingOverrideId(null);
    } catch {
      // Toast handled in mutation
    }
  };

  const handleGenerateBulkPreview = async () => {
    const err = validateBulkPercentage(bulkPercent);
    if (err) {
      showToast({ message: err, variant: 'error' });
      return;
    }
    setIsGeneratingPreview(true);
    try {
      const res = await mutations.bulkAdjustPrices.mutateAsync({
        serviceIds: [serviceId],
        percentageChange: Number(bulkPercent),
        effectiveFrom: toIsoDateString(bulkEffectiveFrom),
        previewOnly: true,
      });
      setBulkPreview(res);
    } catch {
      // Toast handled in mutation
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  const handleApplyBulkPrice = async () => {
    const err = validateBulkPercentage(bulkPercent);
    if (err) {
      showToast({ message: err, variant: 'error' });
      return;
    }
    try {
      await mutations.bulkAdjustPrices.mutateAsync({
        serviceIds: [serviceId],
        percentageChange: Number(bulkPercent),
        effectiveFrom: toIsoDateString(bulkEffectiveFrom),
        previewOnly: false,
      });
      setIsBulkModalOpen(false);
      setBulkPreview(null);
    } catch {
      // Toast handled in mutation
    }
  };

  if (isLoading) {
    return <SMSLoading label="Loading branch pricing..." />;
  }

  return (
    <View testID="service-pricing-tab" style={styles.container}>
      <SMSCard variant="elevated" style={styles.bannerCard}>
        <Text
          style={{
            color: theme.colors.primary,
            fontSize: theme.typography.fontSizes.xs,
            fontWeight: theme.typography.fontWeights.bold,
            textTransform: 'uppercase',
          }}
        >
          Multi-Branch Pricing
        </Text>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.lg,
            fontWeight: theme.typography.fontWeights.bold,
          }}
        >
          Branch Price & Duration Overrides
        </Text>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            lineHeight: 17,
          }}
        >
          Standard organization base price is{' '}
          <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
            ₹{basePrice}
          </Text>
          . Branches can charge custom prices or schedule future rate adjustments.
        </Text>

        {canEdit ? (
          <View style={styles.bannerActions}>
            <SMSButton
              testID="pricing-bulk-adjust-btn"
              title="Bulk Adjust (+%)"
              variant="outline"
              size="sm"
              leftIcon={<TrendingUp size={14} color={theme.colors.primary} />}
              onPress={() => {
                setBulkPreview(null);
                setIsBulkModalOpen(true);
              }}
              style={styles.flex1}
            />
            <SMSButton
              testID="pricing-add-override-btn"
              title="Add Override"
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
              onPress={() => handleOpenAddOverride()}
              style={styles.flex1}
            />
          </View>
        ) : null}
      </SMSCard>

      {branchSummaries.length === 0 ? (
        <SMSCard>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
              textAlign: 'center',
              paddingVertical: 16,
            }}
          >
            No branches configured in this organization.
          </Text>
        </SMSCard>
      ) : (
        <View style={styles.list}>
          {branchSummaries.map((summary) => {
            const isCurrentBranch = summary.branchId === activeBranchId;
            return (
              <SMSCard
                key={summary.branchId}
                testID={`pricing-branch-card-${summary.branchId}`}
                style={[
                  styles.branchCard,
                  isCurrentBranch
                    ? { borderColor: theme.colors.primary }
                    : undefined,
                ]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.flex1}>
                    <View style={styles.titleRow}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.sm,
                          fontWeight: theme.typography.fontWeights.bold,
                        }}
                      >
                        {summary.branchName}
                      </Text>
                      {isCurrentBranch ? (
                        <SMSBadge label="Active" variant="primary" size="sm" />
                      ) : null}
                    </View>
                    {summary.branchCode ? (
                      <Text
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: 11,
                          fontFamily: 'monospace',
                        }}
                      >
                        {summary.branchCode}
                      </Text>
                    ) : null}
                  </View>

                  <SMSBadge
                    label={summary.branchStatus}
                    variant={
                      summary.branchStatus === 'active' ? 'success' : 'warning'
                    }
                    size="sm"
                  />
                </View>

                <View
                  style={[
                    styles.priceBox,
                    {
                      backgroundColor: theme.colors.background,
                      borderColor: theme.colors.border,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  <View>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      ORG BASE: ₹{summary.basePriceAmount}
                    </Text>
                    <Text
                      style={{
                        color: summary.isOverridden
                          ? theme.colors.primary
                          : theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.md,
                        fontWeight: theme.typography.fontWeights.bold,
                        marginTop: 2,
                      }}
                    >
                      ₹{summary.effectivePriceAmount}
                    </Text>
                  </View>

                  <View style={styles.durationRow}>
                    <Clock size={13} color={theme.colors.primary} />
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.semibold,
                      }}
                    >
                      {summary.effectiveDurationMinutes}m
                    </Text>
                  </View>
                </View>

                {summary.futureOverride ? (
                  <View style={styles.scheduledRow}>
                    <Calendar size={12} color={theme.colors.warning} />
                    <Text
                      style={{
                        color: theme.colors.warning,
                        fontSize: 11,
                        fontWeight: theme.typography.fontWeights.semibold,
                      }}
                    >
                      Scheduled: ₹{summary.futureOverride.priceAmount} on{' '}
                      {summary.futureOverride.effectiveFrom?.split('T')[0]}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.rowBetween}>
                  <SMSBadge
                    label={
                      summary.isOverridden
                        ? 'Custom Override'
                        : 'Using Org Default'
                    }
                    variant={summary.isOverridden ? 'primary' : 'neutral'}
                    size="sm"
                  />

                  {canEdit ? (
                    summary.isOverridden ? (
                      <View style={styles.cardActions}>
                        <SMSIconButton
                          testID={`pricing-edit-${summary.branchId}`}
                          accessibilityLabel="Edit price override"
                          variant="outline"
                          onPress={() => handleOpenEditOverride(summary)}
                          icon={<Edit2 size={15} color={theme.colors.primary} />}
                        />
                        <SMSIconButton
                          testID={`pricing-delete-${summary.branchId}`}
                          accessibilityLabel="Remove price override"
                          variant="outline"
                          onPress={() =>
                            setDeletingOverrideId(
                              summary.activeOverride?.id ||
                                summary.allOverrides[0]?.id ||
                                null,
                            )
                          }
                          icon={<Trash2 size={15} color={theme.colors.danger} />}
                        />
                      </View>
                    ) : (
                      <SMSButton
                        testID={`pricing-set-${summary.branchId}`}
                        title="Set Override"
                        variant="outline"
                        size="sm"
                        onPress={() => handleOpenAddOverride(summary.branchId)}
                      />
                    )
                  ) : null}
                </View>
              </SMSCard>
            );
          })}
        </View>
      )}

      {/* Create / Edit Override Modal */}
      <SMSModal
        testID="pricing-override-modal"
        visible={isOverrideModalOpen}
        onClose={() => setIsOverrideModalOpen(false)}
        title={
          editingOverrideId
            ? 'Edit Branch Price Override'
            : 'Create Branch Price Override'
        }
        footer={
          <View style={styles.actions}>
            <SMSButton
              title="Cancel"
              variant="outline"
              onPress={() => setIsOverrideModalOpen(false)}
              style={styles.flex1}
            />
            <SMSButton
              testID="pricing-override-save-btn"
              title="Save Override"
              variant="primary"
              loading={
                mutations.createBranchPricing.isPending ||
                mutations.updateBranchPricing.isPending
              }
              onPress={() => void handleSaveOverride()}
              style={styles.flex1}
            />
          </View>
        }
      >
        <View style={styles.modalForm}>
          {!editingOverrideId ? (
            <SMSDropdown
              testID="pricing-branch-select"
              label="Branch Location"
              required
              placeholder="Select Branch"
              options={branchSummaries.map((b) => ({
                value: b.branchId,
                label: b.branchName,
              }))}
              value={selectedBranchId}
              onChange={setSelectedBranchId}
            />
          ) : null}

          <SMSInput
            testID="pricing-override-amount-input"
            label="Override Price (₹)"
            required
            placeholder="0.00"
            keyboardType="decimal-pad"
            maxLength={11}
            value={priceAmount}
            onChangeText={(val) => setPriceAmount(sanitizeDecimalInput(val))}
            error={
              priceAmount
                ? validatePrice(priceAmount, 'Override price') || undefined
                : undefined
            }
          />

          <SMSInput
            testID="pricing-override-duration-input"
            label="Duration Override (Mins)"
            placeholder="Leave empty for base duration"
            keyboardType="number-pad"
            maxLength={4}
            value={durationOverrideMinutes}
            onChangeText={(val) =>
              setDurationOverrideMinutes(sanitizeIntegerInput(val))
            }
            error={
              durationOverrideMinutes
                ? validateDuration(durationOverrideMinutes, {
                    required: false,
                    label: 'Duration override',
                  }) || undefined
                : undefined
            }
          />

          <SMSDatePicker
            testID="pricing-effective-from"
            label="Effective From"
            required
            value={effectiveFrom}
            onChange={setEffectiveFrom}
            helperText="Scheduled pricing takes effect automatically"
          />

          <SMSDatePicker
            testID="pricing-effective-to"
            label="Effective To (Optional)"
            value={effectiveTo}
            onChange={setEffectiveTo}
            placeholder="Ongoing (No end date)"
            helperText="Leave empty for ongoing override"
          />
        </View>
      </SMSModal>

      {/* Bulk Price Adjustment Modal */}
      <SMSModal
        testID="pricing-bulk-modal"
        visible={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        title="Bulk Price Adjustment Preview"
        footer={
          <View style={styles.actions}>
            <SMSButton
              title="Cancel"
              variant="outline"
              onPress={() => setIsBulkModalOpen(false)}
              style={styles.flex1}
            />
            <SMSButton
              testID="pricing-bulk-apply-btn"
              title="Confirm & Apply"
              variant="primary"
              disabled={!bulkPreview}
              loading={mutations.bulkAdjustPrices.isPending}
              onPress={() => void handleApplyBulkPrice()}
              style={styles.flex1}
            />
          </View>
        }
      >
        <View style={styles.modalForm}>
          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: theme.colors.primarySoft,
                borderColor: theme.colors.primaryBorder,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 17,
              }}
            >
              Apply a percentage price change across all branches for this service. Generate and review the preview before committing prices.
            </Text>
          </View>

          <SMSInput
            testID="pricing-bulk-percent-input"
            label="Percentage Change (%)"
            required
            placeholder="e.g. 5 for +5%, -10 for -10%"
            keyboardType="numbers-and-punctuation"
            maxLength={8}
            value={bulkPercent}
            onChangeText={(val) =>
              setBulkPercent(sanitizeSignedDecimalInput(val))
            }
            error={
              bulkPercent
                ? validateBulkPercentage(bulkPercent) || undefined
                : undefined
            }
          />

          <SMSDatePicker
            testID="pricing-bulk-date"
            label="Effective From Date"
            required
            value={bulkEffectiveFrom}
            onChange={setBulkEffectiveFrom}
          />

          <SMSButton
            testID="pricing-bulk-preview-btn"
            title="Calculate Preview"
            variant="outline"
            loading={isGeneratingPreview}
            onPress={() => void handleGenerateBulkPreview()}
          />

          {bulkPreview ? (
            <View testID="pricing-bulk-preview-list" style={styles.previewList}>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                  textTransform: 'uppercase',
                }}
              >
                Resulting Price Preview ({bulkPreview.totalItems ?? bulkPreview.items.length} branches)
              </Text>
              {bulkPreview.items.map((item, idx) => (
                <View
                  key={`${item.branchId}-${idx}`}
                  style={[
                    styles.previewItem,
                    {
                      backgroundColor: theme.colors.background,
                      borderColor: theme.colors.border,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.bold,
                      flex: 1,
                    }}
                  >
                    {item.branchName}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: 11,
                      fontFamily: 'monospace',
                    }}
                  >
                    ₹{item.currentPrice} →{' '}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.success,
                      fontSize: 12,
                      fontWeight: '700',
                      fontFamily: 'monospace',
                    }}
                  >
                    ₹{item.newPrice}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </SMSModal>

      <SMSConfirmationDialog
        testID="pricing-delete-dialog"
        visible={Boolean(deletingOverrideId)}
        title="Remove Price Override"
        message="Are you sure you want to remove this branch price override? The branch will immediately revert to the organization base price."
        confirmLabel="Remove Override"
        destructive
        loading={mutations.deleteBranchPricing.isPending}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeletingOverrideId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  bannerCard: { gap: 8 },
  bannerActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  flex1: { flex: 1 },
  list: { gap: 12 },
  branchCard: { gap: 10 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  priceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderWidth: 1,
  },
  durationRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  scheduledRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardActions: { flexDirection: 'row', gap: 8 },
  modalForm: { gap: 14 },
  actions: { flexDirection: 'row', gap: 12 },
  infoBanner: { padding: 11, borderWidth: 1 },
  previewList: { gap: 8, marginTop: 4 },
  previewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderWidth: 1,
  },
});
