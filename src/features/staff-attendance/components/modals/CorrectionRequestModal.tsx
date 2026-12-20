import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useToast } from '@/hooks';
import { SMSDatePicker, SMSTimePicker } from '@/components/forms';
import { SMSButton, SMSInput, SMSModal, SMSTextarea } from '@/components/ui';
import { isSmsApiError } from '@/lib/api/errors';
import { staffAttendanceApi } from '../../api/staffAttendance.api';
import {
  fromTimeValue,
  parseYmd,
  toTimeValue,
  toYmd,
} from '../../utils';

export interface CorrectionRequestModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  prefilledDate?: string;
  prefilledAttendanceId?: string | null;
  staffId?: string;
  organizationId: string | null;
}

export function CorrectionRequestModal(props: CorrectionRequestModalProps) {
  if (!props.visible) return null;
  const key = `${props.prefilledAttendanceId ?? 'new'}-${props.prefilledDate ?? 'today'}-${props.staffId ?? 'me'}`;
  return <CorrectionRequestModalBody key={key} {...props} />;
}

function CorrectionRequestModalBody({
  visible,
  onClose,
  onSuccess,
  prefilledDate,
  prefilledAttendanceId,
  staffId,
  organizationId,
}: CorrectionRequestModalProps) {
  const { showToast } = useToast();

  const [correctionDate, setCorrectionDate] = useState<Date>(() =>
    parseYmd(prefilledDate),
  );
  const [requestedCheckIn, setRequestedCheckIn] = useState('09:00');
  const [requestedCheckOut, setRequestedCheckOut] = useState('17:00');
  const [reason, setReason] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!reason.trim()) {
      showToast({
        variant: 'error',
        message: 'A reason is required to submit an attendance correction.',
      });
      return;
    }
    if (!requestedCheckIn && !requestedCheckOut) {
      showToast({
        variant: 'error',
        message: 'Please specify at least one proposed punch time.',
      });
      return;
    }

    const ymd = toYmd(correctionDate);
    setIsSubmitting(true);
    try {
      const requestedCheckInAt = requestedCheckIn
        ? `${ymd}T${requestedCheckIn}:00.000Z`
        : undefined;
      const requestedCheckOutAt = requestedCheckOut
        ? `${ymd}T${requestedCheckOut}:00.000Z`
        : undefined;

      await staffAttendanceApi.submitCorrectionRequest(
        {
          attendanceId: prefilledAttendanceId || undefined,
          staffId: staffId || undefined,
          correctionDate: ymd,
          requestedCheckInAt,
          requestedCheckOutAt,
          reason: reason.trim(),
          supportingDocumentUrl: documentUrl.trim() || undefined,
        },
        organizationId,
      );

      showToast({
        variant: 'success',
        message: 'Correction request submitted and queued for manager review.',
      });
      onSuccess();
      onClose();
    } catch (err) {
      const message = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Failed to submit correction request.';
      showToast({ variant: 'error', message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SMSModal
      testID="correction-request-modal"
      visible={visible}
      onClose={isSubmitting ? () => undefined : onClose}
      dismissOnBackdropPress={!isSubmitting}
      title="Request Attendance Correction"
      subtitle="Submit a formal punch correction request for manager sign-off. Original records remain preserved in audit history."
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
            testID="correction-submit-btn"
            title={isSubmitting ? 'Submitting...' : 'Submit Request'}
            variant="primary"
            loading={isSubmitting}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <SMSDatePicker
          testID="correction-date-picker"
          label="Attendance Date"
          required
          value={correctionDate}
          maxDate={parseYmd()}
          onChange={setCorrectionDate}
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <SMSTimePicker
              testID="correction-checkin-time"
              label="Proposed Check-In"
              value={toTimeValue(requestedCheckIn)}
              startHour={0}
              endHour={23}
              minuteStep={15}
              onChange={(d) => setRequestedCheckIn(fromTimeValue(d))}
            />
          </View>
          <View style={styles.half}>
            <SMSTimePicker
              testID="correction-checkout-time"
              label="Proposed Check-Out"
              value={toTimeValue(requestedCheckOut)}
              startHour={0}
              endHour={23}
              minuteStep={15}
              onChange={(d) => setRequestedCheckOut(fromTimeValue(d))}
            />
          </View>
        </View>

        <SMSTextarea
          testID="correction-reason-input"
          label="Reason for Correction"
          required
          placeholder="e.g. Forgot to clock out at the front-desk tablet when leaving at 5:00 PM."
          value={reason}
          onChangeText={setReason}
          maxLength={255}
          showCharCount
          numberOfLines={3}
        />

        <SMSInput
          testID="correction-document-url-input"
          label="Supporting Document / Evidence Link (Optional)"
          placeholder="https://... (screenshot, note, or reference link)"
          value={documentUrl}
          onChangeText={setDocumentUrl}
          keyboardType="url"
          autoCapitalize="none"
          maxLength={500}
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
