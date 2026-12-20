import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSDropdown } from '@/components/forms';
import { SMSButton, SMSInput, SMSModal } from '@/components/ui';
import type {
  LeaveBranchRef,
  ProcessAccrualPayload,
  ProcessCarryForwardPayload,
} from '../../types';
import { LEAVE_MONTH_OPTIONS } from '../../utils';

export interface AccrualActionModalProps {
  visible: boolean;
  onClose: () => void;
  onProcessAccrual: (payload: ProcessAccrualPayload) => Promise<unknown>;
  onProcessCarryForward: (
    payload: ProcessCarryForwardPayload,
  ) => Promise<unknown>;
  isSubmitting?: boolean;
  branches?: LeaveBranchRef[];
}

export function AccrualActionModal(props: AccrualActionModalProps) {
  if (!props.visible) return null;
  return <AccrualActionModalBody key="accrual-modal" {...props} />;
}

function AccrualActionModalBody({
  visible,
  onClose,
  onProcessAccrual,
  onProcessCarryForward,
  isSubmitting = false,
  branches = [],
}: AccrualActionModalProps) {
  const theme = useSmsTheme();

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [operationType, setOperationType] = useState<
    'monthly' | 'carry_forward'
  >('monthly');
  const [year, setYear] = useState(String(currentYear));
  const [month, setMonth] = useState(String(currentMonth));
  const [fromYear, setFromYear] = useState(String(currentYear - 1));
  const [toYear, setToYear] = useState(String(currentYear));
  const [branchId, setBranchId] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState('');

  const handleSubmit = async () => {
    setFormError('');
    setErrors({});
    const nextErrors: Record<string, string> = {};

    if (operationType === 'monthly') {
      const y = Number(year);
      if (!year || Number.isNaN(y) || y < 2020 || y > 2100) {
        nextErrors.year =
          'Please enter a valid 4-digit year between 2020 and 2100';
      }
    } else {
      const fy = Number(fromYear);
      const ty = Number(toYear);
      if (!fromYear || Number.isNaN(fy) || fy < 2020 || fy > 2100) {
        nextErrors.fromYear =
          'Please enter a valid 4-digit year between 2020 and 2100';
      }
      if (!toYear || Number.isNaN(ty) || ty < 2020 || ty > 2100) {
        nextErrors.toYear =
          'Please enter a valid 4-digit year between 2020 and 2100';
      } else if (ty <= fy) {
        nextErrors.toYear = 'Target year must be greater than closing year';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      if (operationType === 'monthly') {
        await onProcessAccrual({
          year: Number(year),
          month: Number(month),
          branchId: branchId || undefined,
        });
      } else {
        await onProcessCarryForward({
          fromYear: Number(fromYear),
          toYear: Number(toYear),
          branchId: branchId || undefined,
        });
      }
      onClose();
    } catch (err) {
      setFormError(
        isSmsApiError(err)
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Failed to process automated operation',
      );
    }
  };

  return (
    <SMSModal
      testID="accrual-action-modal"
      visible={visible}
      onClose={isSubmitting ? () => undefined : onClose}
      dismissOnBackdropPress={!isSubmitting}
      title="Automated Balance Processing"
      subtitle="Run idempotent monthly accrual or year-end carry-forward rollover"
      footer={
        <View style={styles.footer}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={onClose}
            disabled={isSubmitting}
            style={styles.btn}
          />
          <SMSButton
            testID="accrual-submit-btn"
            title={isSubmitting ? 'Processing...' : 'Execute Processing'}
            variant="primary"
            loading={isSubmitting}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        {formError ? (
          <View
            style={[
              styles.errBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <AlertCircle size={15} color={theme.colors.danger} />
            <Text style={{ color: theme.colors.danger, fontSize: 12, flex: 1 }}>
              {formError}
            </Text>
          </View>
        ) : null}

        <View style={styles.modeGrid}>
          <Pressable
            testID="accrual-mode-monthly"
            onPress={() => setOperationType('monthly')}
            style={[
              styles.modeBtn,
              {
                borderRadius: theme.radius.lg,
                borderColor:
                  operationType === 'monthly'
                    ? theme.colors.primary
                    : theme.colors.borderSubtle,
                backgroundColor:
                  operationType === 'monthly'
                    ? theme.colors.primarySoft
                    : theme.colors.cardHover,
              },
            ]}
          >
            <Text
              style={{
                color:
                  operationType === 'monthly'
                    ? theme.colors.primary
                    : theme.colors.textPrimary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Monthly Accrual
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
              Credits pro-rata monthly days
            </Text>
          </Pressable>

          <Pressable
            testID="accrual-mode-carry"
            onPress={() => setOperationType('carry_forward')}
            style={[
              styles.modeBtn,
              {
                borderRadius: theme.radius.lg,
                borderColor:
                  operationType === 'carry_forward'
                    ? theme.colors.primary
                    : theme.colors.borderSubtle,
                backgroundColor:
                  operationType === 'carry_forward'
                    ? theme.colors.primarySoft
                    : theme.colors.cardHover,
              },
            ]}
          >
            <Text
              style={{
                color:
                  operationType === 'carry_forward'
                    ? theme.colors.primary
                    : theme.colors.textPrimary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Year-End Carry Forward
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
              Rolls over unused days within caps
            </Text>
          </Pressable>
        </View>

        {operationType === 'monthly' ? (
          <View style={styles.row}>
            <View style={styles.half}>
              <SMSInput
                testID="accrual-year-input"
                label="Year"
                required
                keyboardType="numeric"
                value={year}
                onChangeText={(txt) => setYear(txt.replace(/\D/g, '').slice(0, 4))}
                error={errors.year}
                maxLength={4}
              />
            </View>
            <View style={styles.half}>
              <SMSDropdown
                testID="accrual-month-select"
                label="Month"
                required
                options={LEAVE_MONTH_OPTIONS}
                value={month}
                onChange={setMonth}
              />
            </View>
          </View>
        ) : (
          <View style={styles.row}>
            <View style={styles.half}>
              <SMSInput
                testID="carry-from-year-input"
                label="From Year"
                required
                keyboardType="numeric"
                value={fromYear}
                onChangeText={(txt) =>
                  setFromYear(txt.replace(/\D/g, '').slice(0, 4))
                }
                error={errors.fromYear}
                maxLength={4}
              />
            </View>
            <View style={styles.half}>
              <SMSInput
                testID="carry-to-year-input"
                label="To Year"
                required
                keyboardType="numeric"
                value={toYear}
                onChangeText={(txt) =>
                  setToYear(txt.replace(/\D/g, '').slice(0, 4))
                }
                error={errors.toYear}
                maxLength={4}
              />
            </View>
          </View>
        )}

        <SMSDropdown
          testID="accrual-branch-select"
          label="Branch Scope"
          options={[
            { value: '', label: 'All Salon Branches' },
            ...branches.map((b) => ({ value: b.id, label: b.name })),
          ]}
          value={branchId}
          onChange={setBranchId}
        />
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  modeGrid: { flexDirection: 'row', gap: 8 },
  modeBtn: { flex: 1, borderWidth: 1, padding: 10, gap: 2 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
});
