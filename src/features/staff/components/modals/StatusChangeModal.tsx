import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown } from '@/components/forms';
import { SMSButton, SMSModal, SMSTextarea } from '@/components/ui';
import type { EmploymentStatus, StaffRecord } from '../../types';

const STATUS_OPTIONS: { value: EmploymentStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'on_leave', label: 'On Leave' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'terminated', label: 'Terminated' },
];

export interface StatusChangeModalProps {
  visible: boolean;
  onClose: () => void;
  staff: StaffRecord | null;
  onConfirm: (status: EmploymentStatus, reason?: string) => Promise<void> | void;
  loading?: boolean;
}

export function StatusChangeModal(props: StatusChangeModalProps) {
  if (!props.visible || !props.staff) return null;
  return (
    <StatusChangeModalBody
      key={props.staff.id}
      {...props}
      staff={props.staff}
    />
  );
}

function StatusChangeModalBody({
  visible,
  onClose,
  staff,
  onConfirm,
  loading = false,
}: StatusChangeModalProps & { staff: StaffRecord }) {
  const theme = useSmsTheme();
  const [status, setStatus] = useState<EmploymentStatus>(
    staff.employmentStatus ?? 'active',
  );
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if ((status === 'terminated' || status === 'suspended') && !reason.trim()) {
      setError(
        'A documented reason is required when suspending or terminating an employee',
      );
      return;
    }
    setError('');
    await onConfirm(status, reason.trim() || undefined);
  };

  return (
    <SMSModal
      testID="staff-status-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={`Change Employment Status – ${staff.fullName}`}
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
            testID="staff-status-submit-btn"
            title="Update Status"
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <SMSDropdown
          testID="staff-status-select"
          label="Employment Status"
          options={STATUS_OPTIONS}
          value={status}
          onChange={(val) => {
            setStatus(val);
            if (error) setError('');
          }}
        />

        <SMSTextarea
          testID="staff-status-reason-input"
          label="Reason for Status Change"
          required={status === 'terminated' || status === 'suspended'}
          placeholder="e.g. Parental leave, medical leave, resignation, contract completion..."
          value={reason}
          maxLength={255}
          error={error}
          helperText={`${reason.length}/255 characters`}
          onChangeText={(txt) => {
            setReason(txt.slice(0, 255));
            if (error) setError('');
          }}
        />
        {error ? (
          <Text style={{ color: theme.colors.danger, fontSize: 11 }}>{error}</Text>
        ) : null}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
