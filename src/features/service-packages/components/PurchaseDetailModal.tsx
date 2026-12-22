import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ban, Calendar, History, RotateCcw } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSInput, SMSModal } from '@/components/ui';
import { servicePackagesApi } from '../api/servicePackages.api';
import {
  usePackagePurchaseDetailQuery,
  useServicePackageMutations,
} from '../hooks/useServicePackages';
import type {
  CancellationPreviewResponse,
  PackagePurchaseDetailRecord,
} from '../types';
import {
  formatCurrency,
  generateClientIdempotencyKey,
  getPurchaseStatusMeta,
  MAX_PACKAGE_PRICE,
  sanitizeDecimalInput,
  validateDecimalAmount,
} from '../utils/packageValidation';

export interface PurchaseDetailModalProps {
  visible: boolean;
  purchaseId: string | null;
  onClose: () => void;
  onOpenRedeem?: (detail: PackagePurchaseDetailRecord) => void;
}

export function PurchaseDetailModal({
  visible,
  purchaseId,
  onClose,
  onOpenRedeem,
}: PurchaseDetailModalProps) {
  const theme = useSmsTheme();
  const { can } = usePermission();
  const canRedeem = can('service_packages.redeem');
  const canReverse = can('service_packages.reverse_redemption');
  const canCancel = can('service_packages.cancel_purchase');

  const {
    data: detail,
    isLoading,
    isError,
    error,
    refetch,
  } = usePackagePurchaseDetailQuery(visible && purchaseId ? purchaseId : undefined);
  const mutations = useServicePackageMutations();

  const [reversingLogId, setReversingLogId] = useState<string | null>(null);
  const [reverseReason, setReverseReason] = useState('');
  const [showCancelPanel, setShowCancelPanel] = useState(false);
  const [settlementPreview, setSettlementPreview] =
    useState<CancellationPreviewResponse | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundError, setRefundError] = useState('');
  const [cancelIdempotencyKey, setCancelIdempotencyKey] = useState('');

  if (!visible || !purchaseId) return null;

  const handleStartCancel = async () => {
    setShowCancelPanel(true);
    setRefundError('');
    setCancelIdempotencyKey(generateClientIdempotencyKey('ui-cancel'));
    setLoadingPreview(true);
    try {
      const preview =
        await servicePackagesApi.getCancellationPreview(purchaseId);
      setSettlementPreview(preview);
      setRefundAmount(String(preview?.maxRefundableAmount ?? 0));
    } catch {
      setSettlementPreview(null);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleConfirmReverse = async () => {
    if (!reversingLogId || reverseReason.trim().length < 3) return;
    try {
      await mutations.reverseRedemption.mutateAsync({
        purchaseId,
        usageLogId: reversingLogId,
        reason: reverseReason.trim(),
      });
      setReversingLogId(null);
      setReverseReason('');
      void refetch();
    } catch {
      // Toast handled in mutation
    }
  };

  const handleConfirmCancel = async () => {
    if (cancelReason.trim().length < 3) return;
    const maxRefund =
      settlementPreview?.maxRefundableAmount ?? MAX_PACKAGE_PRICE;
    if (refundAmount !== '') {
      const err = validateDecimalAmount(refundAmount, {
        required: false,
        min: 0,
        max: maxRefund,
        label: 'Refund amount',
      });
      if (err) {
        setRefundError(err);
        return;
      }
    }

    try {
      await mutations.cancelPurchase.mutateAsync({
        purchaseId,
        payload: {
          reason: cancelReason.trim(),
          idempotencyKey:
            cancelIdempotencyKey || generateClientIdempotencyKey('ui-cancel'),
          ...(refundAmount !== ''
            ? { refundAmount: Number(refundAmount) }
            : {}),
        },
      });
      setShowCancelPanel(false);
      setCancelReason('');
      setRefundError('');
      void refetch();
    } catch {
      // Toast handled in mutation
    }
  };

  const statusMeta = getPurchaseStatusMeta(detail?.status);
  const firstUnreversedIndex = (detail?.usageLogs ?? []).findIndex(
    (x) => !x.isReversed,
  );

  return (
    <SMSModal
      testID="purchase-detail-modal"
      visible={visible}
      onClose={onClose}
      title={detail?.packageName || 'Package Purchase Ledger'}
      footer={
        <View style={styles.footerRow}>
          {detail &&
          canCancel &&
          detail.status !== 'cancelled' &&
          !showCancelPanel ? (
            <SMSButton
              testID="purchase-start-cancel-btn"
              title="Cancel & Refund"
              variant="danger"
              size="sm"
              leftIcon={<Ban size={13} color={theme.colors.onPrimary} />}
              onPress={() => void handleStartCancel()}
              style={styles.flex1}
            />
          ) : null}
          <SMSButton
            testID="purchase-detail-close-btn"
            title="Close"
            variant="outline"
            onPress={onClose}
            style={styles.flex1}
          />
        </View>
      }
    >
      {isLoading ? (
        <SMSLoading label="Loading immutable purchase ledger..." />
      ) : isError || !detail ? (
        <SMSErrorState
          message={
            normalizeApiError(error).message ||
            'Unable to load purchase details'
          }
          retryLabel="Retry"
          onRetry={() => void refetch()}
        />
      ) : (
        <View style={styles.body}>
          <View
            style={[
              styles.metaHeader,
              { borderBottomColor: theme.colors.borderSubtle },
            ]}
          >
            <View style={styles.flex1}>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                Customer:{' '}
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontWeight: '700',
                  }}
                >
                  {detail.customer?.fullName}
                </Text>{' '}
                • Sold at{' '}
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontWeight: '700',
                  }}
                >
                  {detail.branch?.name}
                </Text>{' '}
                on {detail.purchaseDate}
              </Text>
            </View>
            <SMSBadge
              label={statusMeta.label}
              variant={statusMeta.variant}
              size="sm"
            />
          </View>

          <View style={styles.statsGrid}>
            <View
              style={[
                styles.statTile,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                Price Paid
              </Text>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                  marginTop: 2,
                }}
              >
                {formatCurrency(detail.pricePaidAmount)}
              </Text>
            </View>

            <View
              style={[
                styles.statTile,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                Catalog Snapshot
              </Text>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                  marginTop: 2,
                }}
              >
                {formatCurrency(detail.catalogPriceSnapshot)}
              </Text>
            </View>

            <View
              style={[
                styles.statTile,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                Consumed Value
              </Text>
              <Text
                style={{
                  color: theme.colors.primary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                  marginTop: 2,
                }}
              >
                {formatCurrency(detail.settlement?.consumedValueAmount)}
              </Text>
            </View>

            <View
              style={[
                styles.statTile,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                Expires
              </Text>
              <View style={styles.expiryRow}>
                <Calendar size={12} color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {detail.expiryDate}
                </Text>
              </View>
            </View>
          </View>

          {/* Frozen Purchase Credits */}
          <View style={styles.section}>
            <View style={styles.rowBetween}>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                  textTransform: 'uppercase',
                }}
              >
                Frozen Purchase Credits
              </Text>
              {canRedeem && detail.status === 'active' && onOpenRedeem ? (
                <SMSButton
                  testID="purchase-detail-redeem-btn"
                  title="Redeem Session"
                  variant="primary"
                  size="sm"
                  onPress={() => onOpenRedeem(detail)}
                />
              ) : null}
            </View>

            <View style={styles.creditsList}>
              {(detail.items ?? []).map((item) => (
                <View
                  key={item.id ?? item.serviceId}
                  style={[
                    styles.creditCard,
                    {
                      backgroundColor: theme.colors.background,
                      borderColor: theme.colors.border,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.bold,
                        flex: 1,
                      }}
                    >
                      {item.serviceName}
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.primary,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      {item.quantityRemaining !== null
                        ? `${item.quantityRemaining} of ${item.quantityIncluded} left`
                        : `Unlimited (${item.quantityUsed} used)`}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: 10,
                      fontFamily: 'monospace',
                    }}
                  >
                    Snapshot: {formatCurrency(item.servicePriceSnapshot)} • Used:{' '}
                    {item.quantityUsed}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Cancellation & Settlement Panel */}
          {showCancelPanel ? (
            <View
              testID="purchase-cancel-panel"
              style={[
                styles.cancelPanel,
                {
                  backgroundColor: theme.colors.dangerSoft,
                  borderColor: theme.colors.danger,
                  borderRadius: theme.radius.xl,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text
                  style={{
                    color: theme.colors.danger,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.bold,
                    flex: 1,
                  }}
                >
                  Cancel Purchase & Settlement
                </Text>
                <SMSButton
                  title="Dismiss"
                  variant="ghost"
                  size="sm"
                  onPress={() => setShowCancelPanel(false)}
                />
              </View>

              {loadingPreview ? (
                <SMSLoading label="Calculating settlement cap..." />
              ) : settlementPreview ? (
                <View
                  style={[
                    styles.previewStrip,
                    {
                      backgroundColor: theme.colors.card,
                      borderColor: theme.colors.border,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                    Paid: {formatCurrency(settlementPreview.paidAmount)}
                  </Text>
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                    Consumed:{' '}
                    {formatCurrency(settlementPreview.consumedValueAmount)}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.success,
                      fontSize: 11,
                      fontWeight: '700',
                    }}
                  >
                    Max Refund:{' '}
                    {formatCurrency(settlementPreview.maxRefundableAmount)}
                  </Text>
                </View>
              ) : null}

              <SMSInput
                testID="purchase-cancel-reason-input"
                label="Cancellation Reason"
                required
                maxLength={255}
                value={cancelReason}
                onChangeText={setCancelReason}
                placeholder="Mandatory cancellation reason..."
              />

              <SMSInput
                testID="purchase-cancel-refund-input"
                label="Approved Refund Amount (₹)"
                keyboardType="decimal-pad"
                maxLength={11}
                value={refundAmount}
                onChangeText={(raw) => {
                  const val = sanitizeDecimalInput(raw);
                  setRefundAmount(val);
                  const maxRefund =
                    settlementPreview?.maxRefundableAmount ??
                    MAX_PACKAGE_PRICE;
                  setRefundError(
                    val
                      ? validateDecimalAmount(val, {
                          required: false,
                          min: 0,
                          max: maxRefund,
                          label: 'Refund amount',
                        })
                      : '',
                  );
                }}
                error={refundError || undefined}
                placeholder="Approved refund amount"
              />

              <SMSButton
                testID="purchase-confirm-cancel-btn"
                title="Confirm Cancellation"
                variant="danger"
                loading={mutations.cancelPurchase.isPending}
                disabled={cancelReason.trim().length < 3}
                onPress={() => void handleConfirmCancel()}
              />
            </View>
          ) : null}

          {/* Redemption & Reversal Ledger */}
          <View style={styles.section}>
            <View style={styles.titleRow}>
              <History size={14} color={theme.colors.textMuted} />
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                  textTransform: 'uppercase',
                }}
              >
                Redemption & Reversal Ledger
              </Text>
            </View>

            {(detail.usageLogs ?? []).length === 0 ? (
              <SMSEmptyState
                title="No redemptions yet"
                description="Redemptions recorded at reception or appointments appear here."
              />
            ) : (
              <View style={styles.creditsList}>
                {detail.usageLogs.map((log, idx) => {
                  const canReverseThis =
                    canReverse &&
                    !log.isReversed &&
                    detail.status !== 'cancelled' &&
                    idx === firstUnreversedIndex;

                  return (
                    <View
                      key={log.id}
                      testID={`purchase-usage-log-${log.id}`}
                      style={[
                        styles.logCard,
                        {
                          backgroundColor: log.isReversed
                            ? theme.colors.background
                            : theme.colors.card,
                          borderColor: theme.colors.border,
                          borderRadius: theme.radius.lg,
                          opacity: log.isReversed ? 0.78 : 1,
                        },
                      ]}
                    >
                      <View style={styles.rowBetween}>
                        <View style={styles.flex1}>
                          <Text
                            style={{
                              color: theme.colors.textPrimary,
                              fontSize: theme.typography.fontSizes.xs,
                              fontWeight: theme.typography.fontWeights.bold,
                            }}
                          >
                            {log.serviceName} × {log.quantityUsed}
                          </Text>
                          <Text
                            style={{
                              color: theme.colors.textMuted,
                              fontSize: 10,
                              marginTop: 2,
                            }}
                          >
                            {log.branch?.name} •{' '}
                            {new Date(log.usedAt).toLocaleString()}
                            {log.staffName ? ` • by ${log.staffName}` : ''}
                          </Text>
                        </View>

                        {log.isReversed ? (
                          <SMSBadge
                            label={`Reversed: ${log.reversalReason || ''}`}
                            variant="warning"
                            size="sm"
                          />
                        ) : canReverseThis ? (
                          <SMSButton
                            testID={`purchase-reverse-btn-${log.id}`}
                            title="Reverse"
                            variant="outline"
                            size="sm"
                            leftIcon={
                              <RotateCcw size={12} color={theme.colors.warning} />
                            }
                            onPress={() => {
                              setReversingLogId(log.id);
                              setReverseReason('');
                            }}
                          />
                        ) : null}
                      </View>

                      {reversingLogId === log.id ? (
                        <View
                          style={[
                            styles.reverseBox,
                            { borderTopColor: theme.colors.borderSubtle },
                          ]}
                        >
                          <SMSInput
                            testID="purchase-reverse-reason-input"
                            label="Reversal Reason"
                            required
                            maxLength={255}
                            value={reverseReason}
                            onChangeText={setReverseReason}
                            placeholder="Reason for reversing redemption..."
                          />
                          <View style={styles.footerRow}>
                            <SMSButton
                              title="Cancel"
                              variant="outline"
                              size="sm"
                              onPress={() => setReversingLogId(null)}
                              style={styles.flex1}
                            />
                            <SMSButton
                              testID="purchase-reverse-confirm-btn"
                              title="Confirm"
                              variant="primary"
                              size="sm"
                              loading={mutations.reverseRedemption.isPending}
                              disabled={reverseReason.trim().length < 3}
                              onPress={() => void handleConfirmReverse()}
                              style={styles.flex1}
                            />
                          </View>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </View>
      )}
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  metaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  flex1: { flex: 1 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statTile: {
    width: '48%',
    flexGrow: 1,
    padding: 10,
    borderWidth: 1,
  },
  expiryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  section: { gap: 10 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  creditsList: { gap: 8 },
  creditCard: { padding: 10, borderWidth: 1, gap: 4 },
  cancelPanel: { padding: 12, borderWidth: 1, gap: 10 },
  previewStrip: {
    padding: 10,
    borderWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 6,
  },
  logCard: { padding: 10, borderWidth: 1, gap: 8 },
  reverseBox: { paddingTop: 10, borderTopWidth: 1, gap: 8 },
  footerRow: { flexDirection: 'row', gap: 10 },
});
