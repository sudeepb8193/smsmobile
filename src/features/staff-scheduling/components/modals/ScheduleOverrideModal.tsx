import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import { SMSDatePicker, SMSDropdown, SMSTimePicker } from '@/components/forms';
import { SMSButton, SMSModal, SMSTextarea } from '@/components/ui';
import type {
  CreateScheduleOverridePayload,
  ScheduleOverrideType,
  SchedulingStaffRef,
} from '../../types';
import { fromTimeValue, parseYmd, toTimeValue, toYmd } from '../../utils';

const OVERRIDE_TYPE_OPTIONS: { value: ScheduleOverrideType; label: string }[] = [
  { value: 'extra_shift', label: 'Extra Shift (Work on day off)' },
  { value: 'shift_change', label: 'Shift Change (Different hours)' },
  { value: 'early_leave', label: 'Early Leave (Leave earlier)' },
  { value: 'late_arrival', label: 'Late Arrival (Arrive later)' },
  { value: 'day_off', label: 'One-off Day Off (Full day off)' },
];

export interface ScheduleOverrideModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateScheduleOverridePayload) => Promise<void>;
  staffList?: SchedulingStaffRef[];
  initialStaffId?: string;
  initialDate?: string;
  loading?: boolean;
}

export function ScheduleOverrideModal(props: ScheduleOverrideModalProps) {
  if (!props.visible) return null;
  return (
    <ScheduleOverrideModalBody
      key={`${props.initialStaffId ?? 'any'}-${props.initialDate ?? 'today'}`}
      {...props}
    />
  );
}

function ScheduleOverrideModalBody({
  visible,
  onClose,
  onSubmit,
  staffList = [],
  initialStaffId = '',
  initialDate = '',
  loading = false,
}: ScheduleOverrideModalProps) {
  const theme = useSmsTheme();

  const [staffId, setStaffId] = useState(
    initialStaffId || staffList[0]?.id || '',
  );
  const [overrideDate, setOverrideDate] = useState<Date>(
    () => parseYmd(initialDate) ?? new Date(),
  );
  const [overrideType, setOverrideType] =
    useState<ScheduleOverrideType>('extra_shift');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [reason, setReason] = useState('');
  const [approvalStatus, setApprovalStatus] = useState<'approved' | 'pending'>(
    'approved',
  );
  const [formError, setFormError] = useState<string | null>(null);

  const needsStart =
    overrideType === 'extra_shift' ||
    overrideType === 'shift_change' ||
    overrideType === 'late_arrival';
  const needsEnd =
    overrideType === 'extra_shift' ||
    overrideType === 'shift_change' ||
    overrideType === 'early_leave';

  const handleSubmit = async () => {
    setFormError(null);
    if (!staffId) {
      setFormError('Employee selection is required');
      return;
    }
    if (!reason.trim()) {
      setFormError('A mandatory reason must be provided for audit tracking');
      return;
    }
    if (
      (overrideType === 'extra_shift' || overrideType === 'shift_change') &&
      endTime <= startTime
    ) {
      setFormError('End time must be later than start time');
      return;
    }

    try {
      await onSubmit({
        staffId,
        overrideDate: toYmd(overrideDate),
        overrideType,
        startTime: needsStart ? startTime : null,
        endTime: needsEnd ? endTime : null,
        reason: reason.trim(),
        approvalStatus,
      });
    } catch {
      // handled by caller toast
    }
  };

  return (
    <SMSModal
      testID="schedule-override-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title="Create Schedule Override"
      subtitle="One-off shift adjustment with mandatory audit trail"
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
            testID="override-submit-btn"
            title="Confirm Override"
            variant="primary"
            loading={loading}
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
            <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
              {formError}
            </Text>
          </View>
        ) : null}

        <SMSDropdown
          testID="override-staff-select"
          label="Employee"
          required
          options={staffList.map((s) => ({
            value: s.id,
            label: `${s.fullName}${s.employeeCode ? ` (${s.employeeCode})` : ''}`,
          }))}
          value={staffId}
          onChange={setStaffId}
        />

        <SMSDatePicker
          testID="override-date-picker"
          label="Override Date"
          required
          value={overrideDate}
          onChange={setOverrideDate}
        />

        <SMSDropdown
          testID="override-type-select"
          label="Override Type"
          required
          options={OVERRIDE_TYPE_OPTIONS}
          value={overrideType}
          onChange={(val) => setOverrideType(val as ScheduleOverrideType)}
        />

        {overrideType !== 'day_off' ? (
          <View style={styles.row}>
            {needsStart ? (
              <View style={styles.half}>
                <SMSTimePicker
                  label={
                    overrideType === 'late_arrival'
                      ? 'Arrival Time'
                      : 'Start Time'
                  }
                  required
                  startHour={0}
                  endHour={23}
                  value={toTimeValue(startTime)}
                  onChange={(v) => setStartTime(fromTimeValue(v))}
                />
              </View>
            ) : null}
            {needsEnd ? (
              <View style={styles.half}>
                <SMSTimePicker
                  label={
                    overrideType === 'early_leave'
                      ? 'Departure Time'
                      : 'End Time'
                  }
                  required
                  startHour={0}
                  endHour={23}
                  value={toTimeValue(endTime)}
                  onChange={(v) => setEndTime(fromTimeValue(v))}
                />
              </View>
            ) : null}
          </View>
        ) : null}

        <SMSTextarea
          testID="override-reason-input"
          label="Reason for Override (Mandatory Audit Trail)"
          required
          placeholder="e.g. Wedding party booking support, family event..."
          value={reason}
          maxLength={255}
          helperText={`${reason.length}/255 characters`}
          onChangeText={(t) => setReason(t.slice(0, 255))}
        />

        <View style={styles.group}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 12,
              fontWeight: theme.typography.fontWeights.semibold,
            }}
          >
            Approval Status
          </Text>
          <View style={styles.row}>
            <Pressable
              testID="override-status-approved"
              onPress={() => setApprovalStatus('approved')}
              style={[
                styles.statusChip,
                {
                  borderRadius: theme.radius.md,
                  borderColor:
                    approvalStatus === 'approved'
                      ? theme.colors.success
                      : theme.colors.border,
                  backgroundColor:
                    approvalStatus === 'approved'
                      ? theme.colors.successSoft
                      : theme.colors.cardHover,
                },
              ]}
            >
              <Text
                style={{
                  color:
                    approvalStatus === 'approved'
                      ? theme.colors.success
                      : theme.colors.textSecondary,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                Approved (Immediate)
              </Text>
            </Pressable>

            <Pressable
              testID="override-status-pending"
              onPress={() => setApprovalStatus('pending')}
              style={[
                styles.statusChip,
                {
                  borderRadius: theme.radius.md,
                  borderColor:
                    approvalStatus === 'pending'
                      ? theme.colors.warning
                      : theme.colors.border,
                  backgroundColor:
                    approvalStatus === 'pending'
                      ? theme.colors.warningSoft
                      : theme.colors.cardHover,
                },
              ]}
            >
              <Text
                style={{
                  color:
                    approvalStatus === 'pending'
                      ? theme.colors.warning
                      : theme.colors.textSecondary,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                Pending Sign-off
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
  errBox: { borderWidth: 1, padding: 10 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  group: { gap: 8 },
  statusChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderWidth: 1,
  },
});
