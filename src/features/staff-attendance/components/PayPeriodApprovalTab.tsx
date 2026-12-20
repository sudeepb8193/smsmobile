import { StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Unlock,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDatePicker } from '@/components/forms';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import { SMSAvatar, SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import type { PeriodReviewResponse, PeriodReviewRow } from '../types';
import { parseYmd, toYmd } from '../utils';

export interface PayPeriodApprovalTabProps {
  data?: PeriodReviewResponse | null;
  isLoading?: boolean;
  periodStart: string;
  periodEnd: string;
  onPeriodStartChange: (nextDate: string) => void;
  onPeriodEndChange: (nextDate: string) => void;
  onApproveStaff: (row: PeriodReviewRow) => void;
  onBulkApproveClean: () => void;
  onReopenStaff: (row: PeriodReviewRow) => void;
  canApprove?: boolean;
  canReject?: boolean;
}

export function PayPeriodApprovalTab({
  data,
  isLoading = false,
  periodStart,
  periodEnd,
  onPeriodStartChange,
  onPeriodEndChange,
  onApproveStaff,
  onBulkApproveClean,
  onReopenStaff,
  canApprove = false,
  canReject = false,
}: PayPeriodApprovalTabProps) {
  const theme = useSmsTheme();

  const staffRows = data?.data ?? [];
  const cleanCount = staffRows.filter(
    (r) => r.isClean && r.approvalStatus !== 'approved',
  ).length;

  return (
    <View testID="pay-period-approval-tab" style={styles.container}>
      <SMSCard style={styles.controlsCard}>
        <Text
          style={{
            color: theme.colors.textSecondary,
            fontSize: 12,
            fontWeight: '700',
          }}
        >
          Pay Period Range
        </Text>
        <View style={styles.dateRow}>
          <View style={styles.half}>
            <SMSDatePicker
              testID="period-start-picker"
              label="Start Date"
              value={parseYmd(periodStart)}
              onChange={(d) => onPeriodStartChange(toYmd(d))}
            />
          </View>
          <View style={styles.half}>
            <SMSDatePicker
              testID="period-end-picker"
              label="End Date"
              value={parseYmd(periodEnd)}
              minDate={parseYmd(periodStart)}
              onChange={(d) => onPeriodEndChange(toYmd(d))}
            />
          </View>
        </View>

        {canApprove ? (
          <SMSButton
            testID="bulk-approve-clean-btn"
            title={`Approve All Clean Records (${cleanCount})`}
            variant="primary"
            disabled={cleanCount === 0 || isLoading}
            leftIcon={<ShieldCheck size={15} color="#FFFFFF" />}
            onPress={onBulkApproveClean}
            fullWidth
          />
        ) : null}
      </SMSCard>

      {isLoading && staffRows.length === 0 ? (
        <SMSLoading label="Evaluating pay-period attendance..." />
      ) : staffRows.length === 0 ? (
        <SMSEmptyState
          title="No staff attendance records in this period"
          description="Select a valid period range to review employee attendance for payroll sign-off."
        />
      ) : (
        <View style={styles.list}>
          {staffRows.map((row) => {
            const isApproved = row.approvalStatus === 'approved';
            const isReopened = row.approvalStatus === 'reopened';

            return (
              <SMSCard
                key={row.staffId}
                testID={`period-row-${row.staffId}`}
                style={styles.card}
              >
                <View style={styles.topRow}>
                  <SMSAvatar
                    name={row.fullName}
                    uri={row.profilePhotoUrl}
                    size="sm"
                  />
                  <View style={styles.identity}>
                    <View style={styles.nameLine}>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: 14,
                          fontWeight: '700',
                        }}
                      >
                        {row.fullName}
                      </Text>
                      {isApproved ? (
                        <Lock size={12} color={theme.colors.success} />
                      ) : isReopened ? (
                        <Unlock size={12} color={theme.colors.warning} />
                      ) : null}
                    </View>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      {row.employeeCode} • {row.designation}
                    </Text>
                  </View>
                  <SMSBadge
                    label={
                      isApproved
                        ? 'Approved & Locked'
                        : isReopened
                          ? 'Reopened'
                          : 'Pending Approval'
                    }
                    variant={
                      isApproved ? 'success' : isReopened ? 'warning' : 'neutral'
                    }
                    size="sm"
                  />
                </View>

                <View
                  style={[
                    styles.metricsBox,
                    {
                      backgroundColor: theme.colors.cardHover,
                      borderColor: theme.colors.borderSubtle,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <View style={styles.metricCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Present
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {row.presentDays} / {row.totalRecordedDays}
                    </Text>
                  </View>
                  <View style={styles.metricCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Late / Absent
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.warning,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {row.lateDays}L / {row.absentDays}A
                    </Text>
                  </View>
                  <View style={styles.metricCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Worked
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.success,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {row.totalWorkedHoursFormatted}
                    </Text>
                  </View>
                  <View style={styles.metricCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Overtime
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.primary,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {row.totalOvertimeHoursFormatted}
                    </Text>
                  </View>
                </View>

                <View style={styles.bottomRow}>
                  <View style={styles.metaCol}>
                    {row.pendingCorrectionCount > 0 ? (
                      <View style={styles.pendingWarn}>
                        <AlertTriangle size={13} color={theme.colors.warning} />
                        <Text
                          style={{
                            color: theme.colors.warning,
                            fontSize: 11,
                            fontWeight: '700',
                          }}
                        >
                          {row.pendingCorrectionCount} Pending Correction
                        </Text>
                      </View>
                    ) : (
                      <Text
                        style={{ color: theme.colors.textMuted, fontSize: 11 }}
                      >
                        {row.approvedBy
                          ? `Approved by ${row.approvedBy}`
                          : 'Clean — Ready for sign-off'}
                      </Text>
                    )}
                  </View>

                  {canApprove && !isApproved ? (
                    <SMSButton
                      testID={`period-approve-btn-${row.staffId}`}
                      title="Approve"
                      variant="primary"
                      size="sm"
                      disabled={row.pendingCorrectionCount > 0}
                      leftIcon={<CheckCircle2 size={14} color="#FFFFFF" />}
                      onPress={() => onApproveStaff(row)}
                    />
                  ) : null}

                  {canReject && isApproved ? (
                    <SMSButton
                      testID={`period-reopen-btn-${row.staffId}`}
                      title="Reopen"
                      variant="outline"
                      size="sm"
                      leftIcon={<Unlock size={14} color={theme.colors.warning} />}
                      onPress={() => onReopenStaff(row)}
                    />
                  ) : null}
                </View>
              </SMSCard>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  controlsCard: { gap: 10 },
  dateRow: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  list: { gap: 10 },
  card: { gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  identity: { flex: 1, gap: 2 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metricsBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  metricCell: { width: '46%', gap: 2 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaCol: { flex: 1 },
  pendingWarn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
