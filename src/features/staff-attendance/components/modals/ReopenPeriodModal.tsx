import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Unlock } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { SMSButton, SMSModal, SMSTextarea } from '@/components/ui';
import { isSmsApiError } from '@/lib/api/errors';
import { staffAttendanceApi } from '../../api/staffAttendance.api';
import type { PeriodReviewRow } from '../../types';

export interface ReopenPeriodModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  staff: PeriodReviewRow | null;
  organizationId: string | null;
}

export function ReopenPeriodModal(props: ReopenPeriodModalProps) {
  if (!props.visible || !props.staff) return null;
  return (
    <ReopenPeriodModalBody
      key={props.staff.approvalId ?? props.staff.staffId}
      {...props}
      staff={props.staff}
    />
  );
}

function ReopenPeriodModalBody({
  visible,
  onClose,
  onSuccess,
  staff,
  organizationId,
}: Omit<ReopenPeriodModalProps, 'staff'> & { staff: PeriodReviewRow }) {
  const theme = useSmsTheme();
  const { showToast } = useToast();

  const [reason, setReason] = useState('');
  const [isReopening, setIsReopening] = useState(false);

  const handleReopen = async () => {
    if (!reason.trim()) {
      showToast({
        variant: 'error',
        message:
          'A mandatory justification reason is required to reopen an approved period.',
      });
      return;
    }
    if (!staff.approvalId) {
      showToast({
        variant: 'error',
        message: 'Approval identifier is missing for this employee period.',
      });
      return;
    }

    setIsReopening(true);
    try {
      await staffAttendanceApi.reopenPeriod(
        staff.approvalId,
        { reason: reason.trim() },
        organizationId,
      );

      showToast({
        variant: 'warning',
        message: `Attendance period unlocked for ${staff.fullName}. Records can now accept corrections and will require re-approval.`,
      });
      onSuccess();
      onClose();
    } catch (err) {
      const message = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Failed to reopen period.';
      showToast({ variant: 'error', message });
    } finally {
      setIsReopening(false);
    }
  };

  return (
    <SMSModal
      testID="reopen-period-modal"
      visible={visible}
      onClose={isReopening ? () => undefined : onClose}
      dismissOnBackdropPress={!isReopening}
      title="Reopen Attendance Period"
      subtitle="Unlock historical attendance records to allow retroactive corrections."
      footer={
        <View style={styles.footer}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={onClose}
            disabled={isReopening}
            style={styles.btn}
          />
          <SMSButton
            testID="reopen-period-submit-btn"
            title={isReopening ? 'Reopening...' : 'Confirm Reopen'}
            variant="danger"
            loading={isReopening}
            leftIcon={<Unlock size={15} color="#FFFFFF" />}
            onPress={() => void handleReopen()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <View
          style={[
            styles.warningBox,
            {
              backgroundColor: theme.colors.dangerSoft,
              borderColor: theme.colors.danger,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <AlertTriangle size={18} color={theme.colors.danger} />
          <View style={styles.warningText}>
            <Text
              style={{
                color: theme.colors.danger,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Downstream Payroll Warning:
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 12,
                lineHeight: 17,
              }}
            >
              If Payroll has already consumed or processed figures for this period,
              unlocking it invalidates finalized numbers and may require manual payroll
              recalculation.
            </Text>
          </View>
        </View>

        <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
          Target Employee:{' '}
          <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
            {staff.fullName}
          </Text>{' '}
          ({staff.employeeCode})
        </Text>

        <SMSTextarea
          testID="reopen-reason-input"
          label="Mandatory Reopening Justification"
          required
          placeholder="Explain why this approved period must be reopened (e.g. employee submitted verified late punch correction)..."
          value={reason}
          onChangeText={setReason}
          maxLength={255}
          showCharCount
          numberOfLines={3}
        />
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  warningText: { flex: 1, gap: 2 },
});
