import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertCircle, ShieldAlert, Users } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import { SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSInput,
  SMSSwitch,
} from '@/components/ui';
import {
  useCommissionDefaultsQuery,
  useServiceMutations,
} from '../../hooks/useServices';
import type {
  CommissionDefaultsResponse,
  CommissionType,
  UpdateCommissionDefaultsPayload,
  UpdateCommissionDefaultsResponse,
} from '../../types';
import {
  sanitizeDecimalInput,
  validateCommissionValue,
} from '../../utils/serviceValidation';

export interface CommissionTabProps {
  serviceId: string;
  organizationId?: string | null;
  canEdit: boolean;
}

const COMMISSION_TYPE_OPTIONS: readonly {
  value: CommissionType;
  label: string;
}[] = [
  { value: 'percentage', label: 'Percentage (%) of Service Amount' },
  { value: 'fixed', label: 'Fixed Flat Amount (₹) per Service Delivered' },
];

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

function CommissionEditor({
  serviceId,
  data,
  canEdit,
  onSave,
  isSaving,
}: {
  serviceId: string;
  data: CommissionDefaultsResponse;
  canEdit: boolean;
  onSave: (payload: {
    serviceId: string;
    dto: UpdateCommissionDefaultsPayload;
  }) => Promise<UpdateCommissionDefaultsResponse>;
  isSaving: boolean;
}) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const defaults = data.defaults;

  const [isCommissionEligible, setIsCommissionEligible] = useState(() =>
    Boolean(defaults.isCommissionEligible),
  );
  const [commissionType, setCommissionType] = useState<CommissionType>(
    () => defaults.commissionType ?? 'percentage',
  );
  const [commissionValue, setCommissionValue] = useState(() =>
    String(defaults.commissionValue ?? 0),
  );
  const [effectiveFrom, setEffectiveFrom] = useState<Date>(
    () => parseIsoDate(defaults.effectiveFrom) ?? new Date(),
  );
  const [effectiveTo, setEffectiveTo] = useState<Date | null>(() =>
    parseIsoDate(defaults.effectiveTo),
  );
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  const staffOverrides = data.staffOverrides ?? [];

  const handleSave = async () => {
    let val = 0;
    if (isCommissionEligible) {
      const err = validateCommissionValue(commissionValue, commissionType);
      if (err) {
        showToast({ message: err, variant: 'error' });
        return;
      }
      val = Number(commissionValue);
    }

    try {
      const res = await onSave({
        serviceId,
        dto: {
          isCommissionEligible,
          commissionType,
          commissionValue: val,
          effectiveFrom: toIsoDateString(effectiveFrom),
          effectiveTo: effectiveTo ? toIsoDateString(effectiveTo) : null,
        },
      });
      setWarningMessage(res?.staffOverrideWarning ?? null);
    } catch {
      // Toast handled in mutation
    }
  };

  return (
    <View testID="service-commission-tab" style={styles.container}>
      <SMSCard variant="elevated" style={styles.card}>
        <Text
          style={{
            color: theme.colors.primary,
            fontSize: theme.typography.fontSizes.xs,
            fontWeight: theme.typography.fontWeights.bold,
            textTransform: 'uppercase',
          }}
        >
          Default Commission Configuration
        </Text>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.lg,
            fontWeight: theme.typography.fontWeights.bold,
          }}
        >
          Service Commission Rules
        </Text>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            lineHeight: 17,
          }}
        >
          Define baseline commission payout for stylists delivering this service. When a stylist has no individual override, this default applies automatically.
        </Text>
      </SMSCard>

      {warningMessage ? (
        <View
          testID="commission-dormant-warning"
          style={[
            styles.warningBanner,
            {
              backgroundColor: theme.colors.warningSoft,
              borderColor: theme.colors.warning,
              borderRadius: theme.radius.xl,
            },
          ]}
        >
          <AlertCircle size={18} color={theme.colors.warning} />
          <View style={styles.flex1}>
            <Text
              style={{
                color: theme.colors.warning,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Dormant Staff Overrides Notice
            </Text>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 17,
                marginTop: 2,
              }}
            >
              {warningMessage}
            </Text>
          </View>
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
            testID="commission-eligible-switch"
            label="Commission Eligible"
            description="When disabled, this service is completely excluded from stylist commission calculations"
            value={isCommissionEligible}
            disabled={!canEdit}
            onValueChange={setIsCommissionEligible}
          />
        </View>

        {isCommissionEligible ? (
          <View style={styles.formFields}>
            <SMSDropdown<CommissionType>
              testID="commission-type-selector"
              label="Commission Payout Type"
              required
              disabled={!canEdit}
              options={COMMISSION_TYPE_OPTIONS}
              value={commissionType}
              onChange={setCommissionType}
            />

            <SMSInput
              testID="commission-value-input"
              label={
                commissionType === 'percentage'
                  ? 'Default Commission Rate (%)'
                  : 'Default Flat Payout (₹)'
              }
              required
              disabled={!canEdit}
              placeholder="0.00"
              keyboardType="decimal-pad"
              maxLength={commissionType === 'percentage' ? 6 : 11}
              value={commissionValue}
              onChangeText={(val) =>
                setCommissionValue(sanitizeDecimalInput(val))
              }
              error={
                commissionValue
                  ? validateCommissionValue(commissionValue, commissionType) ||
                    undefined
                  : undefined
              }
            />

            <SMSDatePicker
              testID="commission-effective-from"
              label="Effective From"
              required
              disabled={!canEdit}
              value={effectiveFrom}
              onChange={setEffectiveFrom}
              helperText="Enables scheduling future commission changes"
            />

            <SMSDatePicker
              testID="commission-effective-to"
              label="Effective To (Optional)"
              disabled={!canEdit}
              value={effectiveTo}
              onChange={setEffectiveTo}
              placeholder="Ongoing rate"
              helperText="Leave empty for ongoing rate"
            />
          </View>
        ) : (
          <View
            testID="commission-ineligible-banner"
            style={[
              styles.ineligibleBanner,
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
              <Text style={{ fontWeight: '700' }}>Commission Ineligible: </Text>
              Payout will always be ₹0.00 for this service across all staff members, overriding any individual rates.
            </Text>
          </View>
        )}

        <View
          style={[
            styles.overridesSection,
            { borderTopColor: theme.colors.borderSubtle },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.titleLeft}>
              <Users size={14} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                  textTransform: 'uppercase',
                }}
              >
                Staff Overrides ({staffOverrides.length})
              </Text>
            </View>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Module 06
            </Text>
          </View>

          {staffOverrides.length === 0 ? (
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                fontStyle: 'italic',
              }}
            >
              No staff members have individual overrides for this service. All assigned stylists will receive this default rate.
            </Text>
          ) : (
            <View style={styles.overrideList}>
              {staffOverrides.map((so) => (
                <View
                  key={so.id}
                  style={[
                    styles.overrideRow,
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
                    }}
                  >
                    {so.staffName}
                  </Text>
                  <SMSBadge
                    label={`${so.commissionValue}${so.commissionType === 'percentage' ? '%' : '₹'}`}
                    variant="primary"
                    size="sm"
                  />
                </View>
              ))}
            </View>
          )}
        </View>

        {canEdit ? (
          <SMSButton
            testID="commission-save-btn"
            title="Save Commission Defaults"
            variant="primary"
            loading={isSaving}
            onPress={() => void handleSave()}
          />
        ) : null}
      </SMSCard>
    </View>
  );
}

export function CommissionTab({
  serviceId,
  organizationId,
  canEdit,
}: CommissionTabProps) {
  const { data, isLoading } = useCommissionDefaultsQuery(
    serviceId,
    organizationId,
  );
  const mutations = useServiceMutations(organizationId);

  if (isLoading || !data) {
    return <SMSLoading label="Loading commission rules..." />;
  }

  const syncKey = `${serviceId}-${data.defaults.isCommissionEligible}-${data.defaults.commissionType}-${data.defaults.commissionValue}-${data.defaults.effectiveFrom}`;

  return (
    <CommissionEditor
      key={syncKey}
      serviceId={serviceId}
      data={data}
      canEdit={canEdit}
      onSave={mutations.updateCommissionDefaults.mutateAsync}
      isSaving={mutations.updateCommissionDefaults.isPending}
    />
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  card: { gap: 12 },
  flex1: { flex: 1 },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 13,
    borderWidth: 1,
  },
  toggleBox: { padding: 12, borderWidth: 1 },
  formFields: { gap: 12 },
  ineligibleBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  overridesSection: { paddingTop: 12, borderTopWidth: 1, gap: 10 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  overrideList: { gap: 8 },
  overrideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderWidth: 1,
  },
});
