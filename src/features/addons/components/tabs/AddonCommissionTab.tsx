import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Calculator, Percent, ShieldAlert } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSInput,
  SMSSwitch,
} from '@/components/ui';
import { addonsApi } from '../../api/addons.api';
import {
  useAddonCommissionQuery,
  useAddonMutations,
} from '../../hooks/useAddons';
import type {
  AddonCommissionEvalResponse,
  AddonCommissionResponse,
  AddonCommissionType,
} from '../../types';
import {
  formatCurrency,
  parseIsoDate,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  toIsoDateString,
  validateAddonCommission,
} from '../../utils/addonValidation';

export interface AddonCommissionTabProps {
  addonId: string;
  canEdit?: boolean;
}

const COMMISSION_TYPE_OPTIONS: readonly {
  value: AddonCommissionType;
  label: string;
}[] = [
  {
    value: 'percentage',
    label: 'Percentage (%) of Add-on Selling Price',
  },
  {
    value: 'fixed',
    label: 'Fixed Flat Amount (₹) per Unit Sold',
  },
];

function CommissionEditorForm({
  addonId,
  data,
  canEdit,
}: {
  addonId: string;
  data: AddonCommissionResponse;
  canEdit: boolean;
}) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const mutations = useAddonMutations();

  const [isCommissionEligible, setIsCommissionEligible] = useState(() =>
    Boolean(data?.config?.isCommissionEligible ?? true),
  );
  const [commissionType, setCommissionType] = useState<AddonCommissionType>(
    () => data?.config?.commissionType || 'percentage',
  );
  const [commissionValue, setCommissionValue] = useState(() =>
    String(data?.config?.commissionValue ?? 0),
  );
  const [effectiveFrom, setEffectiveFrom] = useState<string>(
    () => data?.config?.effectiveFrom || toIsoDateString(new Date()),
  );
  const [effectiveTo, setEffectiveTo] = useState<string>(
    () => data?.config?.effectiveTo || '',
  );

  const [previewQty, setPreviewQty] = useState('1');
  const [previewResult, setPreviewResult] =
    useState<AddonCommissionEvalResponse | null>(null);
  const [evaluating, setEvaluating] = useState(false);

  const commissionError = validateAddonCommission({
    isCommissionEligible,
    commissionType,
    commissionValue,
    effectiveFrom,
    effectiveTo,
  });

  const handleSave = async () => {
    if (commissionError) {
      showToast({ message: commissionError, variant: 'error' });
      return;
    }

    try {
      await mutations.updateCommission.mutateAsync({
        addonId,
        payload: {
          isCommissionEligible,
          commissionType,
          commissionValue: isCommissionEligible ? Number(commissionValue) : 0,
          effectiveFrom,
          effectiveTo: effectiveTo || null,
        },
      });
      setPreviewResult(null);
    } catch {
      // Handled by mutation toast
    }
  };

  const handleEvaluatePreview = async () => {
    try {
      setEvaluating(true);
      const res = await addonsApi.evaluateCommission(addonId, {
        quantity: Math.max(1, Number(previewQty || 1)),
      });
      setPreviewResult(res);
    } catch (err) {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to evaluate commission',
        variant: 'error',
      });
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <View style={styles.stack}>
      <SMSCard variant="elevated" style={styles.card}>
        <View
          style={[
            styles.toggleBox,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <SMSSwitch
            testID="addon-commission-eligible-switch"
            label="Commission Eligible"
            description="When disabled, zero commission is earned for selling or performing this add-on regardless of staff role"
            value={isCommissionEligible}
            disabled={!canEdit}
            onValueChange={setIsCommissionEligible}
          />
        </View>

        {isCommissionEligible ? (
          <View style={styles.fieldsStack}>
            <SMSDropdown<AddonCommissionType>
              testID="addon-commission-type-select"
              label="Commission Type"
              disabled={!canEdit}
              options={COMMISSION_TYPE_OPTIONS}
              value={commissionType}
              onChange={setCommissionType}
            />

            <SMSInput
              testID="addon-commission-value-input"
              label={
                commissionType === 'percentage'
                  ? 'Commission Rate (%)'
                  : 'Fixed Commission per Unit (₹)'
              }
              required
              keyboardType="decimal-pad"
              disabled={!canEdit}
              placeholder="0.00"
              leftIcon={<Percent size={15} color={theme.colors.textMuted} />}
              value={commissionValue}
              onChangeText={(raw) =>
                setCommissionValue(sanitizeDecimalInput(raw))
              }
              error={
                commissionValue && commissionError && !effectiveTo
                  ? commissionError
                  : undefined
              }
            />
          </View>
        ) : (
          <View
            testID="addon-commission-ineligible-banner"
            style={[
              styles.ineligibleBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <ShieldAlert size={16} color={theme.colors.danger} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.danger,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 17,
              }}
            >
              <Text style={{ fontWeight: '700' }}>Commission Ineligible:</Text>{' '}
              Payout is always ₹0.00 for this add-on.
            </Text>
          </View>
        )}

        <SMSDatePicker
          testID="addon-commission-effective-from"
          label="Effective From"
          required
          disabled={!canEdit}
          value={parseIsoDate(effectiveFrom)}
          onChange={(d) => setEffectiveFrom(toIsoDateString(d))}
          helperText="Start date in organization timezone"
        />

        <View style={styles.dateRow}>
          <View style={styles.flex1}>
            <SMSDatePicker
              testID="addon-commission-effective-to"
              label="Effective To (Optional)"
              disabled={!canEdit}
              value={parseIsoDate(effectiveTo)}
              onChange={(d) => setEffectiveTo(toIsoDateString(d))}
              helperText="Leave empty for ongoing commission"
            />
          </View>
          {canEdit && effectiveTo ? (
            <SMSButton
              title="Clear"
              variant="ghost"
              size="sm"
              onPress={() => setEffectiveTo('')}
            />
          ) : null}
        </View>

        {canEdit ? (
          <SMSButton
            testID="addon-commission-save-btn"
            title="Save Commission Rules"
            variant="primary"
            loading={mutations.updateCommission.isPending}
            onPress={() => void handleSave()}
            fullWidth
          />
        ) : null}
      </SMSCard>

      {/* Evaluation Preview */}
      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.evalHeader}>
          <Calculator size={16} color={theme.colors.primary} />
          <View style={styles.flex1}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Saved Commission Evaluation Preview (Module 37 Contract)
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                marginTop: 2,
              }}
            >
              Tests the saved database configuration at the add-on&apos;s
              current price ({formatCurrency(data?.priceAmount)}).
            </Text>
          </View>
        </View>

        <View style={styles.evalRow}>
          <View style={styles.qtyBox}>
            <SMSInput
              testID="addon-commission-eval-qty"
              label="Quantity"
              keyboardType="number-pad"
              value={previewQty}
              onChangeText={(raw) =>
                setPreviewQty(sanitizeIntegerInput(raw) || '1')
              }
            />
          </View>
          <SMSButton
            testID="addon-commission-simulate-btn"
            title="Simulate Payout"
            variant="secondary"
            loading={evaluating}
            onPress={() => void handleEvaluatePreview()}
          />
        </View>

        {previewResult ? (
          <View
            testID="addon-commission-eval-result"
            style={[
              styles.resultCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View style={styles.resultRow}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Eligible Sale Total
              </Text>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {formatCurrency(previewResult.eligibleAmount)} (×
                {previewResult.quantity})
              </Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Calculated Commission
              </Text>
              <Text
                style={{
                  color: theme.colors.success,
                  fontSize: theme.typography.fontSizes.md,
                  fontWeight: theme.typography.fontWeights.bold,
                  fontFamily: 'monospace',
                }}
              >
                {formatCurrency(previewResult.calculatedCommissionAmount)}
              </Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Rule Applied
              </Text>
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.semibold,
                  flexShrink: 1,
                  textAlign: 'right',
                }}
              >
                {previewResult.reason ||
                  (previewResult.commissionType === 'percentage'
                    ? `${previewResult.commissionValue}%`
                    : `${formatCurrency(previewResult.commissionValue)} / unit`)}
              </Text>
            </View>
          </View>
        ) : null}
      </SMSCard>
    </View>
  );
}

export function AddonCommissionTab({
  addonId,
  canEdit = false,
}: AddonCommissionTabProps) {
  const theme = useSmsTheme();
  const { data, isLoading, isError, error, refetch, dataUpdatedAt } =
    useAddonCommissionQuery(addonId);

  if (isLoading) {
    return <SMSLoading label="Loading add-on commission rules..." />;
  }

  if (isError || !data) {
    return (
      <SMSErrorState
        message={
          normalizeApiError(error).message ||
          'Unable to load add-on commission rules.'
        }
        retryLabel="Retry"
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <View testID="addon-commission-tab" style={styles.stack}>
      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.flex1}>
            <Text
              style={{
                color: theme.colors.primary,
                fontSize: 11,
                fontWeight: '700',
                textTransform: 'uppercase',
              }}
            >
              Independent Add-on Commission
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
                marginTop: 2,
              }}
            >
              Commission Configuration
            </Text>
          </View>
          <SMSBadge
            label={`Timezone: ${data?.timezone || 'Asia/Kolkata'}`}
            variant="neutral"
            size="sm"
          />
        </View>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            lineHeight: 17,
          }}
        >
          Add-on commission is evaluated independently of the base service&apos;s
          commission rate (Module 11 / Module 37).
        </Text>
      </SMSCard>

      <CommissionEditorForm
        key={`${addonId}:${dataUpdatedAt}`}
        addonId={addonId}
        data={data}
        canEdit={canEdit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  card: { gap: 12 },
  flex1: { flex: 1 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  toggleBox: { padding: 12, borderWidth: 1 },
  fieldsStack: { gap: 12 },
  ineligibleBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  evalHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  evalRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  qtyBox: { width: 100 },
  resultCard: { padding: 12, borderWidth: 1, gap: 8 },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
});
