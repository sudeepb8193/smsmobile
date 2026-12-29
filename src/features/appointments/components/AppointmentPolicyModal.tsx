import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Settings } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown } from '@/components/forms';
import {
  SMSButton,
  SMSInput,
  SMSModal,
  SMSSkeletonCard,
  SMSSwitch,
  SMSTextarea,
} from '@/components/ui';
import { useAppointmentMutations, useAppointmentPolicies } from '../hooks/useAppointments';
import type { AppointmentPolicies } from '../types';
import {
  POLICY_FIELD_RULES,
  type PolicyNumericField,
  validateNumericPolicyField,
} from '../utils/appointmentConstants';

export interface AppointmentPolicyModalProps {
  visible: boolean;
  onClose: () => void;
  branchId?: string;
  orgId?: string | null;
}

interface PolicyFormState {
  appointmentConfirmationMode: 'auto' | 'explicit_customer';
  noShowRiskWindowDays: string;
  noShowRiskThreshold: string;
  onlineBookingEnabled: boolean;
  minBookingLeadMinutes: string;
  maxBookingAdvanceDays: string;
  rescheduleCutoffMinutes: string;
  cancellationCutoffMinutes: string;
  cancellationFeeAmount: string;
  noShowGracePeriodMinutes: string;
  noShowFeeAmount: string;
  cancellationPolicyText: string;
}

function buildInitialPolicyForm(data: AppointmentPolicies): PolicyFormState {
  return {
    appointmentConfirmationMode: data.appointmentConfirmationMode || 'auto',
    noShowRiskWindowDays: String(data.noShowRiskWindowDays ?? 90),
    noShowRiskThreshold: String(data.noShowRiskThreshold ?? 2),
    onlineBookingEnabled: data.branchPolicy?.onlineBookingEnabled ?? true,
    minBookingLeadMinutes: String(data.branchPolicy?.minBookingLeadMinutes ?? 0),
    maxBookingAdvanceDays: String(data.branchPolicy?.maxBookingAdvanceDays ?? 90),
    rescheduleCutoffMinutes: String(data.branchPolicy?.rescheduleCutoffMinutes ?? 120),
    cancellationCutoffMinutes: String(data.branchPolicy?.cancellationCutoffMinutes ?? 120),
    cancellationFeeAmount:
      data.branchPolicy?.cancellationFeeAmount !== null &&
      data.branchPolicy?.cancellationFeeAmount !== undefined
        ? String(data.branchPolicy.cancellationFeeAmount)
        : '',
    noShowGracePeriodMinutes: String(data.branchPolicy?.noShowGracePeriodMinutes ?? 15),
    noShowFeeAmount:
      data.branchPolicy?.noShowFeeAmount !== null &&
      data.branchPolicy?.noShowFeeAmount !== undefined
        ? String(data.branchPolicy.noShowFeeAmount)
        : '',
    cancellationPolicyText: data.branchPolicy?.cancellationPolicyText || '',
  };
}

function AppointmentPolicyForm({
  initialData,
  branchId,
  orgId,
  visible,
  onClose,
}: {
  initialData: AppointmentPolicies;
  branchId?: string;
  orgId?: string | null;
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useSmsTheme();
  const { updatePolicies } = useAppointmentMutations(orgId);
  const [form, setForm] = useState<PolicyFormState>(() => buildInitialPolicyForm(initialData));
  const [errors, setErrors] = useState<Partial<Record<PolicyNumericField, string>>>({});

  const handleNumericChange = (field: PolicyNumericField, rawValue: string) => {
    const rule = POLICY_FIELD_RULES[field];
    const typingPattern = rule.decimal ? /^\d*(?:\.\d{0,2})?$/ : /^\d*$/;

    if (!typingPattern.test(rawValue)) {
      setErrors((prev) => ({
        ...prev,
        [field]: rule.decimal
          ? 'Only numeric values allowed (e.g. 250 or 250.50)'
          : 'Only numbers (0-9) are allowed',
      }));
      return;
    }

    setForm((prev) => ({ ...prev, [field]: rawValue }));
    const errMsg = validateNumericPolicyField(field, rawValue);
    setErrors((prev) => ({ ...prev, [field]: errMsg }));
  };

  const handleSave = async () => {
    const fieldsToValidate: PolicyNumericField[] = [
      'noShowRiskWindowDays',
      'noShowRiskThreshold',
      ...(branchId
        ? ([
            'minBookingLeadMinutes',
            'maxBookingAdvanceDays',
            'noShowGracePeriodMinutes',
            'rescheduleCutoffMinutes',
            'cancellationCutoffMinutes',
            'cancellationFeeAmount',
            'noShowFeeAmount',
          ] as PolicyNumericField[])
        : []),
    ];

    const nextErrors: Partial<Record<PolicyNumericField, string>> = {};
    for (const field of fieldsToValidate) {
      const err = validateNumericPolicyField(field, form[field]);
      if (err) nextErrors[field] = err;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    await updatePolicies.mutateAsync({
      branchId: branchId || undefined,
      appointmentConfirmationMode: form.appointmentConfirmationMode,
      noShowRiskWindowDays: Number(form.noShowRiskWindowDays),
      noShowRiskThreshold: Number(form.noShowRiskThreshold),
      ...(branchId
        ? {
            onlineBookingEnabled: form.onlineBookingEnabled,
            minBookingLeadMinutes: Number(form.minBookingLeadMinutes),
            maxBookingAdvanceDays: Number(form.maxBookingAdvanceDays),
            rescheduleCutoffMinutes: Number(form.rescheduleCutoffMinutes),
            cancellationCutoffMinutes: Number(form.cancellationCutoffMinutes),
            cancellationFeeAmount:
              form.cancellationFeeAmount.trim() !== ''
                ? Number(form.cancellationFeeAmount)
                : null,
            noShowGracePeriodMinutes: Number(form.noShowGracePeriodMinutes),
            noShowFeeAmount:
              form.noShowFeeAmount.trim() !== '' ? Number(form.noShowFeeAmount) : null,
            cancellationPolicyText: form.cancellationPolicyText.trim() || null,
          }
        : {}),
    });
    onClose();
  };

  return (
    <SMSModal
      visible={visible}
      onClose={onClose}
      title="Appointment & Policy Configuration"
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="ghost"
            onPress={onClose}
            disabled={updatePolicies.isPending}
          />
          <SMSButton
            title="Save Policies"
            variant="primary"
            leftIcon={<Settings size={15} color={theme.colors.onPrimary} />}
            loading={updatePolicies.isPending}
            onPress={() => void handleSave()}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <View
          style={[
            styles.sectionBox,
            { backgroundColor: theme.colors.input, borderColor: theme.colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.colors.textMuted }]}>
            Organization Confirmation &amp; Risk Settings
          </Text>

          <SMSDropdown
            label="Confirmation Behavior"
            options={[
              { value: 'auto', label: 'Automatic on Booking' },
              { value: 'explicit_customer', label: 'Explicit Customer Confirmation' },
            ]}
            value={form.appointmentConfirmationMode}
            onChange={(val) =>
              setForm((p) => ({
                ...p,
                appointmentConfirmationMode: val as 'auto' | 'explicit_customer',
              }))
            }
          />

          <View style={styles.twoCol}>
            <SMSInput
              label="Risk Window (Days)"
              required
              keyboardType="number-pad"
              value={form.noShowRiskWindowDays}
              error={errors.noShowRiskWindowDays}
              onChangeText={(text) => handleNumericChange('noShowRiskWindowDays', text)}
              containerStyle={styles.flexOne}
            />
            <SMSInput
              label="Risk Threshold (No-Shows)"
              required
              keyboardType="number-pad"
              value={form.noShowRiskThreshold}
              error={errors.noShowRiskThreshold}
              onChangeText={(text) => handleNumericChange('noShowRiskThreshold', text)}
              containerStyle={styles.flexOne}
            />
          </View>
        </View>

        {branchId ? (
          <View
            style={[
              styles.sectionBox,
              { backgroundColor: theme.colors.input, borderColor: theme.colors.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.colors.textMuted }]}>
              Branch Booking, Cutoff &amp; Fee Policy
            </Text>

            <SMSSwitch
              label="Online Booking Enabled"
              value={form.onlineBookingEnabled}
              onValueChange={(v) => setForm((p) => ({ ...p, onlineBookingEnabled: v }))}
            />

            <View style={styles.twoCol}>
              <SMSInput
                label="Min Lead Time (Mins)"
                required
                keyboardType="number-pad"
                value={form.minBookingLeadMinutes}
                error={errors.minBookingLeadMinutes}
                onChangeText={(text) => handleNumericChange('minBookingLeadMinutes', text)}
                containerStyle={styles.flexOne}
              />
              <SMSInput
                label="Max Advance (Days)"
                required
                keyboardType="number-pad"
                value={form.maxBookingAdvanceDays}
                error={errors.maxBookingAdvanceDays}
                onChangeText={(text) => handleNumericChange('maxBookingAdvanceDays', text)}
                containerStyle={styles.flexOne}
              />
            </View>

            <View style={styles.twoCol}>
              <SMSInput
                label="Grace Period (Mins)"
                required
                keyboardType="number-pad"
                value={form.noShowGracePeriodMinutes}
                error={errors.noShowGracePeriodMinutes}
                onChangeText={(text) => handleNumericChange('noShowGracePeriodMinutes', text)}
                containerStyle={styles.flexOne}
              />
              <SMSInput
                label="Reschedule Cutoff (Mins)"
                required
                keyboardType="number-pad"
                value={form.rescheduleCutoffMinutes}
                error={errors.rescheduleCutoffMinutes}
                onChangeText={(text) => handleNumericChange('rescheduleCutoffMinutes', text)}
                containerStyle={styles.flexOne}
              />
            </View>

            <View style={styles.twoCol}>
              <SMSInput
                label="Cancel Cutoff (Mins)"
                required
                keyboardType="number-pad"
                value={form.cancellationCutoffMinutes}
                error={errors.cancellationCutoffMinutes}
                onChangeText={(text) => handleNumericChange('cancellationCutoffMinutes', text)}
                containerStyle={styles.flexOne}
              />
              <SMSInput
                label="Cancellation Fee"
                placeholder="0.00"
                keyboardType="decimal-pad"
                value={form.cancellationFeeAmount}
                error={errors.cancellationFeeAmount}
                onChangeText={(text) => handleNumericChange('cancellationFeeAmount', text)}
                containerStyle={styles.flexOne}
              />
            </View>

            <SMSInput
              label="No-Show Fee"
              placeholder="0.00"
              keyboardType="decimal-pad"
              value={form.noShowFeeAmount}
              error={errors.noShowFeeAmount}
              onChangeText={(text) => handleNumericChange('noShowFeeAmount', text)}
            />

            <SMSTextarea
              label="Branch Cancellation Policy Text"
              minHeight={72}
              value={form.cancellationPolicyText}
              onChangeText={(text) =>
                setForm((p) => ({ ...p, cancellationPolicyText: text }))
              }
            />
          </View>
        ) : (
          <Text style={{ fontSize: 12, color: theme.colors.textMuted }}>
            Select a specific branch to edit branch-level booking cutoffs, grace period, and fees.
          </Text>
        )}
      </View>
    </SMSModal>
  );
}

export function AppointmentPolicyModal({
  visible,
  onClose,
  branchId,
  orgId,
}: AppointmentPolicyModalProps) {
  const { data, isLoading } = useAppointmentPolicies(branchId, orgId, visible);

  if (!visible) return null;

  if (isLoading || !data) {
    return (
      <SMSModal
        visible={visible}
        onClose={onClose}
        title="Appointment & Policy Configuration"
        footer={<SMSButton title="Cancel" variant="ghost" onPress={onClose} />}
      >
        <View style={{ gap: 10 }}>
          <SMSSkeletonCard />
          <SMSSkeletonCard />
        </View>
      </SMSModal>
    );
  }

  return (
    <AppointmentPolicyForm
      key={`${branchId || 'org'}-${data.appointmentConfirmationMode}-${data.noShowRiskThreshold}-${data.branchPolicy?.noShowGracePeriodMinutes ?? 'none'}`}
      initialData={data}
      branchId={branchId}
      orgId={orgId}
      visible={visible}
      onClose={onClose}
    />
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  sectionBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  twoCol: { flexDirection: 'row', gap: 10 },
  flexOne: { flex: 1 },
  footerRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
});
