import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertCircle, Scale } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSDropdown } from '@/components/forms';
import { SMSButton, SMSInput, SMSModal, SMSTextarea } from '@/components/ui';
import type {
  AdjustBalancePayload,
  LeaveStaffRef,
  LeaveTypeRecord,
} from '../../types';
import { getStaffDisplayName } from '../../utils';

export interface AdjustBalanceModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: AdjustBalancePayload) => Promise<unknown>;
  isSubmitting?: boolean;
  staffList?: LeaveStaffRef[];
  leaveTypes?: LeaveTypeRecord[];
  defaultStaffId?: string;
  defaultLeaveTypeId?: string;
}

export function AdjustBalanceModal(props: AdjustBalanceModalProps) {
  if (!props.visible) return null;
  const key = `adjust-${props.defaultStaffId || 'any'}-${props.defaultLeaveTypeId || 'any'}`;
  return <AdjustBalanceModalBody key={key} {...props} />;
}

function AdjustBalanceModalBody({
  visible,
  onClose,
  onSubmit,
  isSubmitting = false,
  staffList = [],
  leaveTypes = [],
  defaultStaffId = '',
  defaultLeaveTypeId = '',
}: AdjustBalanceModalProps) {
  const theme = useSmsTheme();

  const [staffId, setStaffId] = useState(defaultStaffId);
  const [leaveTypeId, setLeaveTypeId] = useState(defaultLeaveTypeId);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [adjustmentDays, setAdjustmentDays] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState('');

  const clearError = (field: string) => {
    setErrors((prev) =>
      prev[field] ? { ...prev, [field]: undefined } : prev,
    );
    if (formError) setFormError('');
  };

  const handleSignedDecimalChange = (raw: string) => {
    clearError('adjustmentDays');
    const isNegative = raw.startsWith('-');
    const isPositive = raw.startsWith('+');
    let clean = raw.replace(/[^0-9.]/g, '');
    const parts = clean.split('.');
    if (parts.length > 2) {
      clean = `${parts[0]}.${parts.slice(1).join('')}`;
    }
    const sign = isNegative ? '-' : isPositive ? '+' : '';
    setAdjustmentDays(`${sign}${clean}`.slice(0, 6));
  };

  const handleSubmit = async () => {
    setFormError('');
    const nextErrors: Record<string, string> = {};

    if (!staffId) nextErrors.staffId = 'Please select an employee';
    if (!leaveTypeId) nextErrors.leaveTypeId = 'Please select a leave category';

    const yearNum = Number.parseInt(year, 10);
    if (!year || Number.isNaN(yearNum) || yearNum < 2020 || yearNum > 2100) {
      nextErrors.year =
        'Please enter a valid 4-digit calendar year (2020 - 2100)';
    }

    const daysNum = Number.parseFloat(adjustmentDays);
    if (
      adjustmentDays === '' ||
      Number.isNaN(daysNum) ||
      daysNum === 0 ||
      daysNum < -365 ||
      daysNum > 365
    ) {
      nextErrors.adjustmentDays =
        'Please enter a valid non-zero adjustment amount (-365 to +365 days)';
    }

    if (!reason.trim() || reason.trim().length < 5) {
      nextErrors.reason =
        'A clear justification reason (minimum 5 characters) is mandatory';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      await onSubmit({
        staffId,
        leaveTypeId,
        balanceYear: yearNum,
        year: yearNum,
        adjustmentDays: daysNum,
        reason: reason.trim(),
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setFormError(
        isSmsApiError(err)
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Failed to adjust balance',
      );
    }
  };

  const activeTypes = leaveTypes.filter((lt) =>
    lt.status ? lt.status === 'active' : (lt.isActive ?? true),
  );

  return (
    <SMSModal
      testID="adjust-balance-modal"
      visible={visible}
      onClose={isSubmitting ? () => undefined : onClose}
      dismissOnBackdropPress={!isSubmitting}
      title="Manual Leave Balance Adjustment"
      subtitle="Recorded immutably in the balance audit ledger"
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
            testID="adjust-balance-submit-btn"
            title={isSubmitting ? 'Saving...' : 'Commit Adjustment'}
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

        <View
          style={[
            styles.infoBox,
            {
              backgroundColor: theme.colors.warningSoft,
              borderColor: theme.colors.warning,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Scale size={15} color={theme.colors.warning} />
          <Text style={{ color: theme.colors.textPrimary, fontSize: 11, flex: 1 }}>
            Manual adjustments modify available leave balance and write an
            immutable entry in the audit ledger with your mandatory reason.
          </Text>
        </View>

        <SMSDropdown
          testID="adjust-staff-select"
          label="Employee"
          required
          searchable
          placeholder="Select employee..."
          options={staffList.map((s) => ({
            value: s.id,
            label: `${getStaffDisplayName(s)} (${s.employeeCode || s.id.slice(0, 8)})`,
          }))}
          value={staffId}
          onChange={(val) => {
            setStaffId(val);
            clearError('staffId');
          }}
          error={errors.staffId}
        />

        <SMSDropdown
          testID="adjust-type-select"
          label="Leave Type"
          required
          placeholder="Select leave type..."
          options={activeTypes.map((lt) => ({
            value: lt.id,
            label: `${lt.name} (${lt.code})`,
          }))}
          value={leaveTypeId}
          onChange={(val) => {
            setLeaveTypeId(val);
            clearError('leaveTypeId');
          }}
          error={errors.leaveTypeId}
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <SMSInput
              testID="adjust-year-input"
              label="Calendar Year"
              required
              keyboardType="numeric"
              value={year}
              onChangeText={(txt) => {
                setYear(txt.replace(/\D/g, '').slice(0, 4));
                clearError('year');
              }}
              error={errors.year}
              maxLength={4}
            />
          </View>
          <View style={styles.half}>
            <SMSInput
              testID="adjust-days-input"
              label="Adjustment (+/-)"
              required
              placeholder="e.g. +2.0 or -1.5"
              value={adjustmentDays}
              onChangeText={handleSignedDecimalChange}
              error={errors.adjustmentDays}
              maxLength={6}
            />
          </View>
        </View>

        <SMSTextarea
          testID="adjust-reason-input"
          label="Audit Justification Reason"
          required
          placeholder="e.g. Compensatory off for emergency weekend shift..."
          value={reason}
          onChangeText={(txt) => {
            setReason(txt);
            clearError('reason');
          }}
          error={errors.reason}
          maxLength={255}
          showCharCount
          numberOfLines={2}
        />

        <SMSTextarea
          testID="adjust-notes-input"
          label="Additional Notes (Optional)"
          placeholder="Reference ticket or manager approval details..."
          value={notes}
          onChangeText={setNotes}
          maxLength={255}
          showCharCount
          numberOfLines={2}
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
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
});
