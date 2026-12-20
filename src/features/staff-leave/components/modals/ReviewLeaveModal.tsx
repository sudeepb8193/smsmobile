import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AlertCircle,
  Calendar,
  CheckCircle,
  Clock,
  ExternalLink,
  FileText,
  XCircle,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSAvatar, SMSBadge, SMSButton, SMSModal, SMSTextarea } from '@/components/ui';
import type { LeaveRequestRecord, ReviewLeavePayload } from '../../types';
import { formatShortDate, getStaffDisplayName } from '../../utils';

export interface ReviewLeaveModalProps {
  visible: boolean;
  onClose: () => void;
  request: LeaveRequestRecord | null;
  onReview: (args: {
    id: string;
    payload: ReviewLeavePayload;
  }) => Promise<unknown>;
  isSubmitting?: boolean;
}

export function ReviewLeaveModal(props: ReviewLeaveModalProps) {
  if (!props.visible || !props.request) return null;
  return (
    <ReviewLeaveModalBody
      key={props.request.id}
      {...props}
      request={props.request}
    />
  );
}

function ReviewLeaveModalBody({
  visible,
  onClose,
  request,
  onReview,
  isSubmitting = false,
}: Omit<ReviewLeaveModalProps, 'request'> & { request: LeaveRequestRecord }) {
  const theme = useSmsTheme();

  const [action, setAction] = useState<'approve' | 'reject'>('approve');
  const [rejectionReason, setRejectionReason] = useState('');
  const [notes, setNotes] = useState('');
  const [rejectionError, setRejectionError] = useState('');
  const [formError, setFormError] = useState('');

  const staffName = getStaffDisplayName(request.staff);
  const leaveType = request.leaveType ?? {};
  const balance = request.balanceMetrics ?? null;
  const availableDays = balance
    ? Number(balance.availableDays ?? balance.availableBalance ?? 0)
    : null;
  const requestedDays = Number(request.totalDays ?? request.durationDays ?? 0);
  const projectedBalance =
    availableDays !== null ? availableDays - requestedDays : null;

  const handleExecute = async () => {
    setFormError('');
    setRejectionError('');

    if (
      action === 'reject' &&
      (!rejectionReason.trim() || rejectionReason.trim().length < 3)
    ) {
      setRejectionError(
        'Please specify a rejection reason of at least 3 characters for the audit trail',
      );
      return;
    }

    try {
      await onReview({
        id: request.id,
        payload: {
          action,
          rejectionReason:
            action === 'reject' ? rejectionReason.trim() : undefined,
          notes: notes.trim() || undefined,
        },
      });
      onClose();
    } catch (err) {
      setFormError(
        isSmsApiError(err)
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Failed to review leave request',
      );
    }
  };

  return (
    <SMSModal
      testID="review-leave-modal"
      visible={visible}
      onClose={isSubmitting ? () => undefined : onClose}
      dismissOnBackdropPress={!isSubmitting}
      title="Review Leave Application"
      subtitle="Evaluate staffing impact and balance before approving or rejecting"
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
            testID="review-leave-submit-btn"
            title={
              action === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'
            }
            variant={action === 'approve' ? 'primary' : 'danger'}
            loading={isSubmitting}
            onPress={() => void handleExecute()}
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
            styles.staffCard,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <SMSAvatar
            name={staffName}
            uri={request.staff?.profilePhotoUrl}
            size="md"
          />
          <View style={styles.staffInfo}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 15,
                fontWeight: '700',
              }}
            >
              {staffName}
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Code: {request.staff?.employeeCode || 'N/A'} •{' '}
              {request.branch?.name ||
                request.staff?.homeBranch?.name ||
                request.staff?.branch?.name ||
                'All Branches'}
            </Text>
          </View>
          <SMSBadge
            label={`${leaveType.name || 'Leave'} (${leaveType.code || 'LV'})`}
            variant="primary"
            size="sm"
          />
        </View>

        <View style={styles.row}>
          <View
            style={[
              styles.metaBox,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <View style={styles.metaLabel}>
              <Calendar size={12} color={theme.colors.primary} />
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                Requested Period
              </Text>
            </View>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              {formatShortDate(request.startDate)} —{' '}
              {formatShortDate(request.endDate)}
            </Text>
          </View>

          <View
            style={[
              styles.metaBox,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <View style={styles.metaLabel}>
              <Clock size={12} color={theme.colors.primary} />
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                Duration
              </Text>
            </View>
            <Text
              style={{
                color: theme.colors.primary,
                fontSize: 13,
                fontWeight: '800',
              }}
            >
              {requestedDays} {requestedDays === 1 ? 'Day' : 'Days'}
            </Text>
          </View>
        </View>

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
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Reason:
          </Text>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 13,
              fontStyle: 'italic',
            }}
          >
            &quot;{request.reason || 'No reason provided'}&quot;
          </Text>
          {request.supportingDocumentUrl ? (
            <Pressable
              onPress={() => {
                if (request.supportingDocumentUrl) {
                  void Linking.openURL(request.supportingDocumentUrl);
                }
              }}
              style={styles.docLink}
            >
              <FileText size={13} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.primary,
                  fontSize: 12,
                  fontWeight: '600',
                  textDecorationLine: 'underline',
                }}
              >
                View Attachment
              </Text>
              <ExternalLink size={11} color={theme.colors.primary} />
            </Pressable>
          ) : null}
          {request.emergencyContactPhone ? (
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Emergency Phone: {request.emergencyContactPhone}
            </Text>
          ) : null}
        </View>

        {availableDays !== null && projectedBalance !== null ? (
          <View style={styles.impactRow}>
            <View
              style={[
                styles.impactBox,
                {
                  backgroundColor: theme.colors.cardHover,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                Available
              </Text>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 14,
                  fontWeight: '700',
                }}
              >
                {availableDays}d
              </Text>
            </View>
            <View
              style={[
                styles.impactBox,
                {
                  backgroundColor: theme.colors.cardHover,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                Requested
              </Text>
              <Text
                style={{
                  color: theme.colors.warning,
                  fontSize: 14,
                  fontWeight: '700',
                }}
              >
                -{requestedDays}d
              </Text>
            </View>
            <View
              style={[
                styles.impactBox,
                {
                  backgroundColor: theme.colors.cardHover,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                Projected
              </Text>
              <Text
                style={{
                  color:
                    projectedBalance < 0
                      ? theme.colors.danger
                      : theme.colors.success,
                  fontSize: 14,
                  fontWeight: '800',
                }}
              >
                {projectedBalance}d
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.actionRow}>
          <Pressable
            testID="review-action-approve"
            onPress={() => {
              setAction('approve');
              setRejectionError('');
            }}
            style={[
              styles.actionChip,
              {
                borderRadius: theme.radius.md,
                borderColor:
                  action === 'approve'
                    ? theme.colors.success
                    : theme.colors.borderSubtle,
                backgroundColor:
                  action === 'approve'
                    ? theme.colors.successSoft
                    : theme.colors.cardHover,
              },
            ]}
          >
            <CheckCircle
              size={15}
              color={
                action === 'approve'
                  ? theme.colors.success
                  : theme.colors.textMuted
              }
            />
            <Text
              style={{
                color:
                  action === 'approve'
                    ? theme.colors.success
                    : theme.colors.textSecondary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Approve Application
            </Text>
          </Pressable>

          <Pressable
            testID="review-action-reject"
            onPress={() => setAction('reject')}
            style={[
              styles.actionChip,
              {
                borderRadius: theme.radius.md,
                borderColor:
                  action === 'reject'
                    ? theme.colors.danger
                    : theme.colors.borderSubtle,
                backgroundColor:
                  action === 'reject'
                    ? theme.colors.dangerSoft
                    : theme.colors.cardHover,
              },
            ]}
          >
            <XCircle
              size={15}
              color={
                action === 'reject'
                  ? theme.colors.danger
                  : theme.colors.textMuted
              }
            />
            <Text
              style={{
                color:
                  action === 'reject'
                    ? theme.colors.danger
                    : theme.colors.textSecondary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Reject Application
            </Text>
          </Pressable>
        </View>

        {action === 'reject' ? (
          <SMSTextarea
            testID="review-leave-rejection-input"
            label="Rejection Reason (Audit Trail Mandate)"
            required
            placeholder="State operational, staffing, or policy reason for rejection..."
            value={rejectionReason}
            onChangeText={(txt) => {
              setRejectionReason(txt);
              setRejectionError('');
            }}
            error={rejectionError}
            maxLength={255}
            showCharCount
            numberOfLines={2}
          />
        ) : null}

        <SMSTextarea
          testID="review-leave-notes-input"
          label="Manager Internal Notes (Optional)"
          placeholder="Add shift coverage instructions or internal notes..."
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
  staffCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  staffInfo: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', gap: 10 },
  metaBox: { flex: 1, borderWidth: 1, padding: 10, gap: 4 },
  metaLabel: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  reasonBox: { borderWidth: 1, padding: 10, gap: 6 },
  docLink: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  impactRow: { flexDirection: 'row', gap: 8 },
  impactBox: { flex: 1, padding: 10, alignItems: 'center', gap: 2 },
  actionRow: { flexDirection: 'row', gap: 8 },
  actionChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingVertical: 10,
    gap: 6,
  },
});
