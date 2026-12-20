import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import { SMSButton, SMSInput, SMSModal } from '@/components/ui';
import type {
  CommissionOverrideItem,
  CommissionType,
  CreateOrUpdateCommissionOverridePayload,
  ResolvedCommissionServiceItem,
} from '../../types';

const TYPE_OPTIONS: { value: CommissionType; label: string }[] = [
  { value: 'percentage', label: 'Percentage (%)' },
  { value: 'fixed', label: 'Fixed Amount (₹)' },
];

function toYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseYmd(value?: string | null): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export interface CommissionOverrideModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (payload: CreateOrUpdateCommissionOverridePayload) => Promise<void> | void;
  assignedServices: ResolvedCommissionServiceItem[];
  initialData?: CommissionOverrideItem | null;
  loading?: boolean;
}

export function CommissionOverrideModal(props: CommissionOverrideModalProps) {
  if (!props.visible) return null;
  return (
    <CommissionOverrideModalBody
      key={props.initialData?.id ?? 'new'}
      {...props}
    />
  );
}

function CommissionOverrideModalBody({
  visible,
  onClose,
  onSave,
  assignedServices = [],
  initialData = null,
  loading = false,
}: CommissionOverrideModalProps) {
  const theme = useSmsTheme();
  const [scope, setScope] = useState<'staff_wide' | 'service'>(
    initialData?.serviceId ? 'service' : 'staff_wide',
  );
  const [serviceId, setServiceId] = useState(initialData?.serviceId ?? '');
  const [commissionType, setCommissionType] = useState<CommissionType>(
    initialData?.commissionType ?? 'percentage',
  );
  const [commissionValue, setCommissionValue] = useState(
    initialData?.commissionValue !== undefined &&
      initialData?.commissionValue !== null
      ? String(initialData.commissionValue)
      : '',
  );
  const [effectiveFrom, setEffectiveFrom] = useState<Date>(
    () => parseYmd(initialData?.effectiveFrom) ?? new Date(),
  );
  const [effectiveTo, setEffectiveTo] = useState<Date | null>(() =>
    parseYmd(initialData?.effectiveTo),
  );
  const [error, setError] = useState('');

  const serviceOptions = useMemo(
    () =>
      assignedServices.map((srv) => ({
        value: srv.serviceId,
        label: `${srv.serviceName} (${srv.categoryName ?? 'General'})`,
      })),
    [assignedServices],
  );

  const fromYmd = toYmd(effectiveFrom);
  const toYmdStr = effectiveTo ? toYmd(effectiveTo) : null;

  const handleSubmit = async () => {
    setError('');

    if (scope === 'service' && !serviceId) {
      setError('Please select a service for service-specific override');
      return;
    }

    const val = parseFloat(commissionValue);
    if (Number.isNaN(val) || val < 0) {
      setError('Please enter a valid positive commission value');
      return;
    }

    if (commissionType === 'percentage' && val > 100) {
      setError('Commission percentage cannot exceed 100%');
      return;
    }

    if (toYmdStr && toYmdStr < fromYmd) {
      setError('Effective To date cannot be earlier than Effective From date');
      return;
    }

    await onSave({
      serviceId: scope === 'service' ? serviceId : null,
      commissionType,
      commissionValue: val,
      effectiveFrom: fromYmd,
      effectiveTo: toYmdStr,
    });
  };

  return (
    <SMSModal
      testID="commission-override-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={initialData ? 'Update Commission Override' : 'New Commission Override'}
      footer={
        <View style={styles.footer}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={onClose}
            disabled={loading}
            style={styles.btn}
          />
          <SMSButton
            testID="commission-override-submit-btn"
            title={initialData ? 'Update Override' : 'Save Override'}
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        {error ? (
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
              {error}
            </Text>
          </View>
        ) : null}

        {!initialData ? (
          <View style={styles.scopeGroup}>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              Override Scope
            </Text>
            <View style={styles.scopeRow}>
              <Pressable
                testID="commission-scope-staff-wide"
                onPress={() => setScope('staff_wide')}
                style={[
                  styles.scopeBtn,
                  {
                    borderColor:
                      scope === 'staff_wide'
                        ? theme.colors.primary
                        : theme.colors.borderSubtle,
                    backgroundColor:
                      scope === 'staff_wide'
                        ? theme.colors.primarySoft
                        : theme.colors.card,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <Text
                  style={{
                    color:
                      scope === 'staff_wide'
                        ? theme.colors.primary
                        : theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.bold,
                    textAlign: 'center',
                  }}
                >
                  Staff-Wide Default
                </Text>
              </Pressable>

              <Pressable
                testID="commission-scope-service"
                onPress={() => setScope('service')}
                style={[
                  styles.scopeBtn,
                  {
                    borderColor:
                      scope === 'service'
                        ? theme.colors.primary
                        : theme.colors.borderSubtle,
                    backgroundColor:
                      scope === 'service'
                        ? theme.colors.primarySoft
                        : theme.colors.card,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <Text
                  style={{
                    color:
                      scope === 'service'
                        ? theme.colors.primary
                        : theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.bold,
                    textAlign: 'center',
                  }}
                >
                  Specific Service
                </Text>
              </Pressable>
            </View>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 11,
              }}
            >
              {scope === 'staff_wide'
                ? 'Applies to all eligible services unless overridden by a service-specific rate.'
                : 'Applies only to the selected service, taking precedence over the staff-wide rate.'}
            </Text>
          </View>
        ) : null}

        {scope === 'service' && !initialData ? (
          <SMSDropdown
            testID="commission-target-service-select"
            label="Target Service"
            required
            placeholder="Select assigned service..."
            options={serviceOptions}
            value={serviceId}
            onChange={(val) => {
              setServiceId(val);
              setError('');
            }}
          />
        ) : null}

        <SMSDropdown
          testID="commission-type-select"
          label="Commission Type"
          options={TYPE_OPTIONS}
          value={commissionType}
          onChange={setCommissionType}
        />

        <SMSInput
          testID="commission-value-input"
          label={`Rate Value (${commissionType === 'percentage' ? '%' : '₹'})`}
          required
          keyboardType="decimal-pad"
          placeholder={commissionType === 'percentage' ? 'e.g. 12.5' : 'e.g. 250'}
          value={commissionValue}
          onChangeText={(txt) => {
            setCommissionValue(txt.replace(/[^0-9.]/g, ''));
            setError('');
          }}
        />

        <SMSDatePicker
          testID="commission-effective-from-picker"
          label="Effective From"
          required
          value={effectiveFrom}
          onChange={(d) => {
            setEffectiveFrom(d);
            setError('');
          }}
        />

        <View style={styles.dateClearWrap}>
          <SMSDatePicker
            testID="commission-effective-to-picker"
            label="Effective To (Optional)"
            placeholder="Leave blank for ongoing"
            value={effectiveTo}
            onChange={(d) => {
              setEffectiveTo(d);
              setError('');
            }}
            helperText="Leave blank for ongoing."
          />
          {effectiveTo ? (
            <SMSButton
              title="Clear End Date"
              variant="ghost"
              size="sm"
              onPress={() => setEffectiveTo(null)}
            />
          ) : null}
        </View>

        {commissionValue.trim() ? (
          <View
            style={[
              styles.previewBox,
              {
                backgroundColor: theme.colors.primarySoft,
                borderColor: theme.colors.primary,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text
              style={{
                color: theme.colors.primary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Preview Resolution:
            </Text>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                marginTop: 2,
                lineHeight: 16,
              }}
            >
              This staff member will earn{' '}
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {commissionValue}
                {commissionType === 'percentage' ? '%' : ' ₹'}
              </Text>{' '}
              commission on{' '}
              {scope === 'service'
                ? 'the selected service'
                : 'all eligible services'}{' '}
              effective from {fromYmd} {toYmdStr ? `until ${toYmdStr}` : '(ongoing)'}.
            </Text>
          </View>
        ) : null}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  errorBox: { padding: 10, borderWidth: 1 },
  scopeGroup: { gap: 6 },
  scopeRow: { flexDirection: 'row', gap: 10 },
  scopeBtn: { flex: 1, borderWidth: 1.5, paddingVertical: 10, paddingHorizontal: 8 },
  dateClearWrap: { gap: 4 },
  previewBox: { padding: 12, borderWidth: 1 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
