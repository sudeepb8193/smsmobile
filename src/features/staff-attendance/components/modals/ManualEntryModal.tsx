import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useToast } from '@/hooks';
import { SMSDatePicker, SMSDropdown, SMSTimePicker } from '@/components/forms';
import { SMSButton, SMSModal, SMSTextarea } from '@/components/ui';
import { isSmsApiError } from '@/lib/api/errors';
import { staffAttendanceApi } from '../../api/staffAttendance.api';
import type { AttendanceStaffOption } from '../../types';
import {
  fromTimeValue,
  parseYmd,
  toTimeValue,
  toYmd,
} from '../../utils';

export interface ManualEntryModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  staffList?: AttendanceStaffOption[];
  branchId: string;
  organizationId: string | null;
}

export function ManualEntryModal(props: ManualEntryModalProps) {
  if (!props.visible) return null;
  return <ManualEntryModalBody key={`manual-${props.branchId}`} {...props} />;
}

function ManualEntryModalBody({
  visible,
  onClose,
  onSuccess,
  staffList = [],
  branchId,
  organizationId,
}: ManualEntryModalProps) {
  const { showToast } = useToast();

  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [attendanceDate, setAttendanceDate] = useState<Date>(() => new Date());
  const [checkInTime, setCheckInTime] = useState('09:00');
  const [checkOutTime, setCheckOutTime] = useState('17:00');
  const [status, setStatus] = useState<
    'present' | 'late' | 'early_exit' | 'half_day' | 'absent'
  >('present');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!selectedStaffId) {
      showToast({ variant: 'error', message: 'Please select an employee.' });
      return;
    }
    if (!branchId) {
      showToast({ variant: 'error', message: 'Please select an active branch.' });
      return;
    }

    const ymd = toYmd(attendanceDate);
    setIsSubmitting(true);
    try {
      const checkInAt = checkInTime ? `${ymd}T${checkInTime}:00.000Z` : undefined;
      const checkOutAt = checkOutTime ? `${ymd}T${checkOutTime}:00.000Z` : undefined;

      await staffAttendanceApi.submitManualAttendance(
        {
          staffId: selectedStaffId,
          branchId,
          attendanceDate: ymd,
          checkInAt,
          checkOutAt,
          status,
          reason: reason.trim() || undefined,
        },
        organizationId,
      );

      showToast({
        variant: 'success',
        message: 'Manual attendance recorded successfully.',
      });
      onSuccess();
      onClose();
    } catch (err) {
      const message = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Failed to record manual attendance.';
      showToast({ variant: 'error', message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SMSModal
      testID="manual-entry-modal"
      visible={visible}
      onClose={isSubmitting ? () => undefined : onClose}
      dismissOnBackdropPress={!isSubmitting}
      title="Manual Attendance Entry"
      subtitle="Record an authorized manager attendance punch on behalf of an employee."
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
            testID="manual-entry-submit-btn"
            title={isSubmitting ? 'Recording...' : 'Save Attendance'}
            variant="primary"
            loading={isSubmitting}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <SMSDropdown
          testID="manual-staff-select"
          label="Employee"
          required
          searchable
          placeholder="Select staff member..."
          options={staffList.map((s) => ({
            value: s.id,
            label: `${s.fullName} (${s.employeeCode})`,
          }))}
          value={selectedStaffId}
          onChange={setSelectedStaffId}
        />

        <SMSDatePicker
          testID="manual-date-picker"
          label="Attendance Date"
          required
          value={attendanceDate}
          maxDate={parseYmd()}
          onChange={setAttendanceDate}
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <SMSTimePicker
              testID="manual-checkin-time"
              label="Check-In Time"
              value={toTimeValue(checkInTime)}
              startHour={0}
              endHour={23}
              minuteStep={15}
              onChange={(d) => setCheckInTime(fromTimeValue(d))}
            />
          </View>
          <View style={styles.half}>
            <SMSTimePicker
              testID="manual-checkout-time"
              label="Check-Out Time"
              value={toTimeValue(checkOutTime)}
              startHour={0}
              endHour={23}
              minuteStep={15}
              onChange={(d) => setCheckOutTime(fromTimeValue(d))}
            />
          </View>
        </View>

        <SMSDropdown
          testID="manual-status-select"
          label="Override Status"
          options={[
            { value: 'present', label: 'Present' },
            { value: 'late', label: 'Late' },
            { value: 'early_exit', label: 'Early Exit' },
            { value: 'half_day', label: 'Half Day' },
            { value: 'absent', label: 'Absent' },
          ]}
          value={status}
          onChange={(val) =>
            setStatus(
              val as 'present' | 'late' | 'early_exit' | 'half_day' | 'absent',
            )
          }
        />

        <SMSTextarea
          testID="manual-reason-input"
          label="Manager Reason / Note (Optional)"
          placeholder="e.g. Employee forgot card, manager verified physical arrival."
          value={reason}
          onChangeText={setReason}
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
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
