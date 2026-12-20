import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Plus, Sparkles } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
} from '@/components/ui';
import type { LeaveBalanceRecord, LeaveRequestRecord } from '../types';
import { formatShortDate, getLeaveStatusMeta } from '../utils';

export interface MyLeaveTabProps {
  balances: LeaveBalanceRecord[];
  requests: LeaveRequestRecord[];
  isLoadingBalances?: boolean;
  isLoadingRequests?: boolean;
  onOpenApplyModal: () => void;
  onCancelRequest: (args: { id: string; reason?: string }) => Promise<unknown>;
  isCancelling?: boolean;
}

export function MyLeaveTab({
  balances,
  requests,
  isLoadingBalances = false,
  isLoadingRequests = false,
  onOpenApplyModal,
  onCancelRequest,
  isCancelling = false,
}: MyLeaveTabProps) {
  const theme = useSmsTheme();
  const [cancellingRequestId, setCancellingRequestId] = useState<string | null>(
    null,
  );

  const handleConfirmCancel = async () => {
    if (!cancellingRequestId) return;
    try {
      await onCancelRequest({
        id: cancellingRequestId,
        reason: 'Cancelled by employee',
      });
    } finally {
      setCancellingRequestId(null);
    }
  };

  return (
    <View testID="my-leave-tab" style={styles.container}>
      <SMSCard style={styles.bannerCard}>
        <View style={styles.bannerTitleRow}>
          <Sparkles size={16} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 15,
              fontWeight: '700',
            }}
          >
            My Leave Balances &amp; History
          </Text>
        </View>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
          Review your annual leave quotas, apply for time off, and track
          approval statuses.
        </Text>
        <SMSButton
          testID="my-leave-apply-btn"
          title="Apply for Leave"
          variant="primary"
          size="sm"
          leftIcon={<Plus size={14} color="#FFFFFF" />}
          onPress={onOpenApplyModal}
        />
      </SMSCard>

      <Text
        style={{
          color: theme.colors.textMuted,
          fontSize: 11,
          fontWeight: '800',
          textTransform: 'uppercase',
        }}
      >
        Available Leave Allowances
      </Text>

      {isLoadingBalances ? (
        <SMSLoading label="Loading personal leave quotas..." />
      ) : balances.length > 0 ? (
        <View style={styles.balanceGrid}>
          {balances.map((b) => {
            const available = Number(
              b.availableDays ?? b.closingBalanceDays ?? 0,
            );
            const entitled = Number(
              b.entitledDays ??
                b.openingBalanceDays ??
                b.leaveType?.annualEntitlementDays ??
                0,
            );
            const used = Number(b.usedDays ?? 0);
            const pending = Number(b.pendingDays ?? 0);

            return (
              <SMSCard
                key={b.id || b.leaveTypeId}
                testID={`my-balance-card-${b.leaveTypeId}`}
                style={styles.balanceCard}
              >
                <View style={styles.balanceTop}>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 13,
                      fontWeight: '700',
                      flex: 1,
                    }}
                  >
                    {b.leaveType?.name || 'Leave'}
                  </Text>
                  <SMSBadge
                    label={b.leaveType?.code || 'LV'}
                    variant="neutral"
                    size="sm"
                  />
                </View>

                <View style={styles.balanceNumRow}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 26,
                      fontWeight: '800',
                    }}
                  >
                    {available}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    days left
                  </Text>
                </View>

                <View
                  style={[
                    styles.balanceMetaRow,
                    { borderTopColor: theme.colors.borderSubtle },
                  ]}
                >
                  <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                    Entitled: {entitled}d
                  </Text>
                  <Text style={{ color: theme.colors.danger, fontSize: 10 }}>
                    Used: {used}d
                  </Text>
                  <Text style={{ color: theme.colors.warning, fontSize: 10 }}>
                    Pend: {pending}d
                  </Text>
                </View>
              </SMSCard>
            );
          })}
        </View>
      ) : (
        <SMSCard>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: 12,
              textAlign: 'center',
            }}
          >
            No active leave balances assigned. Contact your salon manager to
            initialize leave quotas.
          </Text>
        </SMSCard>
      )}

      <Text
        style={{
          color: theme.colors.textMuted,
          fontSize: 11,
          fontWeight: '800',
          textTransform: 'uppercase',
        }}
      >
        My Leave Request History
      </Text>

      {isLoadingRequests ? (
        <SMSLoading label="Loading leave request history..." />
      ) : requests.length > 0 ? (
        <View style={styles.historyList}>
          {requests.map((req) => {
            const meta = getLeaveStatusMeta(req.status);
            const isFutureOrPending =
              req.status === 'pending' ||
              (req.status === 'approved' &&
                new Date(req.startDate) >= new Date());

            return (
              <SMSCard
                key={req.id}
                testID={`my-leave-req-${req.id}`}
                style={styles.reqCard}
              >
                <View style={styles.reqTop}>
                  <View style={styles.reqTitleWrap}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 14,
                        fontWeight: '700',
                      }}
                    >
                      {req.leaveType?.name || 'Leave Request'}
                    </Text>
                    <Text
                      style={{ color: theme.colors.textMuted, fontSize: 11 }}
                    >
                      {formatShortDate(req.startDate)} —{' '}
                      {formatShortDate(req.endDate)} •{' '}
                      {Number(req.totalDays ?? req.durationDays ?? 0)} day(s)
                    </Text>
                  </View>
                  <SMSBadge
                    label={meta.label}
                    variant={meta.variant}
                    size="sm"
                  />
                </View>

                {req.isHalfDay ? (
                  <Text
                    style={{
                      color: theme.colors.primary,
                      fontSize: 11,
                      fontWeight: '600',
                    }}
                  >
                    Half Day (
                    {req.halfDayPeriod === 'FIRST_HALF' ||
                    req.halfDayPeriod === 'morning'
                      ? 'Morning'
                      : 'Afternoon'}
                    )
                  </Text>
                ) : null}

                {req.reason ? (
                  <Text
                    numberOfLines={2}
                    style={{ color: theme.colors.textSecondary, fontSize: 12 }}
                  >
                    {req.reason}
                  </Text>
                ) : null}

                {isFutureOrPending && req.status !== 'cancelled' ? (
                  <View style={styles.reqActions}>
                    <SMSButton
                      testID={`my-leave-cancel-${req.id}`}
                      title="Cancel Request"
                      variant="outline"
                      size="sm"
                      onPress={() => setCancellingRequestId(req.id)}
                    />
                  </View>
                ) : null}
              </SMSCard>
            );
          })}
        </View>
      ) : (
        <SMSEmptyState
          title="No Leave Requests Found"
          description="You have not submitted any leave applications yet."
          actionLabel="Apply for Leave"
          onAction={onOpenApplyModal}
        />
      )}

      <SMSConfirmationDialog
        visible={Boolean(cancellingRequestId)}
        onCancel={() => setCancellingRequestId(null)}
        onConfirm={() => void handleConfirmCancel()}
        title="Cancel Leave Request?"
        message="Are you sure you want to cancel this leave application? Any deducted or reserved leave balance will be restored automatically."
        confirmLabel="Yes, Cancel Leave"
        cancelLabel="Keep Request"
        destructive
        loading={isCancelling}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  bannerCard: { gap: 8 },
  bannerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  balanceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  balanceCard: { width: '48%', gap: 6 },
  balanceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  balanceNumRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  balanceMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 6,
  },
  historyList: { gap: 10 },
  reqCard: { gap: 6 },
  reqTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  reqTitleWrap: { flex: 1, gap: 2 },
  reqActions: { alignItems: 'flex-end', marginTop: 4 },
});
