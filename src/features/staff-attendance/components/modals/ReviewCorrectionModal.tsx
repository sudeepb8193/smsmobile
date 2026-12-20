import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  XCircle,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { SMSBadge, SMSButton, SMSModal, SMSTextarea } from '@/components/ui';
import { isSmsApiError } from '@/lib/api/errors';
import { staffAttendanceApi } from '../../api/staffAttendance.api';
import type { AttendanceCorrectionRecord } from '../../types';
import { formatDisplayDate, formatTimeIso } from '../../utils';

export interface ReviewCorrectionModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  correction: AttendanceCorrectionRecord | null;
  organizationId: string | null;
}

export function ReviewCorrectionModal(props: ReviewCorrectionModalProps) {
  if (!props.visible || !props.correction) return null;
  return (
    <ReviewCorrectionModalBody
      key={props.correction.id}
      {...props}
      correction={props.correction}
    />
  );
}

function ReviewCorrectionModalBody({
  visible,
  onClose,
  onSuccess,
  correction,
  organizationId,
}: Omit<ReviewCorrectionModalProps, 'correction'> & {
  correction: AttendanceCorrectionRecord;
}) {
  const theme = useSmsTheme();
  const { showToast } = useToast();

  const [reviewNotes, setReviewNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleAction = async (action: 'approve' | 'reject') => {
    setIsProcessing(true);
    try {
      const payload = { reviewNotes: reviewNotes.trim() || undefined };
      if (action === 'approve') {
        await staffAttendanceApi.approveCorrection(
          correction.id,
          payload,
          organizationId,
        );
        showToast({
          variant: 'success',
          message: `Correction for ${correction.staff?.fullName || 'employee'} approved.`,
        });
      } else {
        await staffAttendanceApi.rejectCorrection(
          correction.id,
          payload,
          organizationId,
        );
        showToast({
          variant: 'info',
          message: 'Correction request rejected.',
        });
      }

      onSuccess();
      onClose();
    } catch (err) {
      const message = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : `Failed to ${action} correction.`;
      showToast({ variant: 'error', message });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <SMSModal
      testID="review-correction-modal"
      visible={visible}
      onClose={isProcessing ? () => undefined : onClose}
      dismissOnBackdropPress={!isProcessing}
      title="Review Attendance Correction"
      subtitle="Inspect employee punch correction request and apply or reject the proposed change."
      footer={
        <View style={styles.footer}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={onClose}
            disabled={isProcessing}
          />
          <View style={styles.actionPair}>
            <SMSButton
              testID="review-reject-btn"
              title="Reject"
              variant="danger"
              disabled={isProcessing}
              leftIcon={<XCircle size={15} color="#FFFFFF" />}
              onPress={() => void handleAction('reject')}
              style={styles.flexBtn}
            />
            <SMSButton
              testID="review-approve-btn"
              title="Approve"
              variant="primary"
              disabled={isProcessing}
              loading={isProcessing}
              leftIcon={<CheckCircle2 size={15} color="#FFFFFF" />}
              onPress={() => void handleAction('approve')}
              style={styles.flexBtn}
            />
          </View>
        </View>
      }
    >
      <View style={styles.body}>
        <View
          style={[
            styles.summaryBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <View style={styles.summaryInfo}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 14,
                fontWeight: '700',
              }}
            >
              {correction.staff?.fullName ?? 'Staff Member'}
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              ID: {correction.staff?.employeeCode ?? '—'} •{' '}
              {correction.staff?.homeBranch?.name ?? 'Branch'}
            </Text>
          </View>
          <SMSBadge label="Pending Review" variant="warning" size="sm" />
        </View>

        <View style={styles.compareRow}>
          <View
            style={[
              styles.compareCard,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <View style={styles.compareHeader}>
              <Clock size={12} color={theme.colors.textMuted} />
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                  fontWeight: '700',
                }}
              >
                Originally Recorded
              </Text>
            </View>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              In:{' '}
              <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
                {formatTimeIso(correction.attendance?.checkInAt, 'None')}
              </Text>
            </Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              Out:{' '}
              <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
                {formatTimeIso(correction.attendance?.checkOutAt, 'None')}
              </Text>
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11, marginTop: 2 }}>
              Status: {correction.attendance?.status ?? 'absent'}
            </Text>
          </View>

          <View
            style={[
              styles.compareCard,
              {
                backgroundColor: theme.colors.primarySoft,
                borderColor: theme.colors.primary,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <View style={styles.compareHeader}>
              <ArrowRight size={12} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.primary,
                  fontSize: 11,
                  fontWeight: '700',
                }}
              >
                Requested Times
              </Text>
            </View>
            <Text style={{ color: theme.colors.textPrimary, fontSize: 12 }}>
              In:{' '}
              <Text style={{ color: theme.colors.success, fontWeight: '700' }}>
                {formatTimeIso(correction.requestedCheckInAt, 'None')}
              </Text>
            </Text>
            <Text style={{ color: theme.colors.textPrimary, fontSize: 12 }}>
              Out:{' '}
              <Text style={{ color: theme.colors.success, fontWeight: '700' }}>
                {formatTimeIso(correction.requestedCheckOutAt, 'None')}
              </Text>
            </Text>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: 11,
                marginTop: 2,
              }}
            >
              Date: {formatDisplayDate(correction.correctionDate)}
            </Text>
          </View>
        </View>

        <View>
          <Text
            style={{
              color: theme.colors.textSecondary,
              fontSize: 11,
              fontWeight: '700',
              marginBottom: 4,
            }}
          >
            Reason Stated by Staff:
          </Text>
          <View
            style={[
              styles.reasonBox,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 13,
                fontStyle: 'italic',
              }}
            >
              &quot;{correction.reason}&quot;
            </Text>
          </View>
        </View>

        {correction.supportingDocumentUrl ? (
          <Pressable
            onPress={() => {
              if (correction.supportingDocumentUrl) {
                void Linking.openURL(correction.supportingDocumentUrl);
              }
            }}
            style={styles.evidenceLink}
          >
            <FileText size={14} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.primary,
                fontSize: 12,
                fontWeight: '600',
                textDecorationLine: 'underline',
              }}
            >
              View Document / Evidence
            </Text>
          </Pressable>
        ) : null}

        <SMSTextarea
          testID="review-notes-input"
          label="Manager Review Notes (Optional)"
          placeholder="Add explanation for approval or rejection..."
          value={reviewNotes}
          onChangeText={setReviewNotes}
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
  footer: { gap: 8 },
  actionPair: { flexDirection: 'row', gap: 10 },
  flexBtn: { flex: 1 },
  summaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  summaryInfo: { flex: 1, gap: 2 },
  compareRow: { flexDirection: 'row', gap: 10 },
  compareCard: { flex: 1, borderWidth: 1, padding: 10, gap: 4 },
  compareHeader: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 },
  reasonBox: { borderWidth: 1, padding: 10 },
  evidenceLink: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
