import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertCircle, Lock, ShieldCheck } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { SMSButton, SMSModal } from '@/components/ui';
import { isSmsApiError } from '@/lib/api/errors';
import { staffAttendanceApi } from '../../api/staffAttendance.api';
import type { PeriodReviewRow } from '../../types';

export interface PeriodApprovalModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  staff: PeriodReviewRow | null;
  periodStart: string;
  periodEnd: string;
  branchId: string;
  organizationId: string | null;
}

export function PeriodApprovalModal(props: PeriodApprovalModalProps) {
  if (!props.visible || !props.staff) return null;
  return (
    <PeriodApprovalModalBody
      key={`${props.staff.staffId}-${props.periodStart}-${props.periodEnd}`}
      {...props}
      staff={props.staff}
    />
  );
}

function PeriodApprovalModalBody({
  visible,
  onClose,
  onSuccess,
  staff,
  periodStart,
  periodEnd,
  branchId,
  organizationId,
}: Omit<PeriodApprovalModalProps, 'staff'> & { staff: PeriodReviewRow }) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const [isApproving, setIsApproving] = useState(false);

  const handleApprove = async () => {
    setIsApproving(true);
    try {
      await staffAttendanceApi.approvePeriod(
        {
          branchId,
          staffId: staff.staffId,
          periodStart,
          periodEnd,
        },
        organizationId,
      );

      showToast({
        variant: 'success',
        message: `Attendance period signed off and locked for ${staff.fullName}. Ready for payroll.`,
      });
      onSuccess();
      onClose();
    } catch (err) {
      const message = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Failed to approve attendance period.';
      showToast({ variant: 'error', message });
    } finally {
      setIsApproving(false);
    }
  };

  return (
    <SMSModal
      testID="period-approval-modal"
      visible={visible}
      onClose={isApproving ? () => undefined : onClose}
      dismissOnBackdropPress={!isApproving}
      title="Approve & Lock Attendance Period"
      subtitle="Formal manager sign-off for payroll processing."
      footer={
        <View style={styles.footer}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={onClose}
            disabled={isApproving}
            style={styles.btn}
          />
          <SMSButton
            testID="period-approval-submit-btn"
            title={isApproving ? 'Locking...' : 'Sign Off & Lock'}
            variant="primary"
            loading={isApproving}
            leftIcon={<Lock size={15} color="#FFFFFF" />}
            onPress={() => void handleApprove()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <View
          style={[
            styles.banner,
            {
              backgroundColor: theme.colors.primarySoft,
              borderColor: theme.colors.primary,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <View style={styles.bannerTitle}>
            <ShieldCheck size={18} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 14,
                fontWeight: '700',
              }}
            >
              {staff.fullName} ({staff.employeeCode})
            </Text>
          </View>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
            Period:{' '}
            <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
              {periodStart} to {periodEnd}
            </Text>
          </Text>
        </View>

        <View style={styles.statsGrid}>
          <View
            style={[
              styles.statBox,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
              Present Days
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 15,
                fontWeight: '800',
              }}
            >
              {staff.presentDays}
            </Text>
          </View>
          <View
            style={[
              styles.statBox,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
              Late Arrivals
            </Text>
            <Text
              style={{
                color: theme.colors.warning,
                fontSize: 15,
                fontWeight: '800',
              }}
            >
              {staff.lateDays}
            </Text>
          </View>
          <View
            style={[
              styles.statBox,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
              Total Worked
            </Text>
            <Text
              style={{
                color: theme.colors.success,
                fontSize: 15,
                fontWeight: '800',
              }}
            >
              {staff.totalWorkedHoursFormatted}
            </Text>
          </View>
          <View
            style={[
              styles.statBox,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
              Overtime
            </Text>
            <Text
              style={{
                color: theme.colors.primary,
                fontSize: 15,
                fontWeight: '800',
              }}
            >
              {staff.totalOvertimeHoursFormatted}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.warningBox,
            {
              backgroundColor: theme.colors.warningSoft,
              borderColor: theme.colors.warning,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <AlertCircle size={16} color={theme.colors.warning} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 12,
              flex: 1,
              lineHeight: 17,
            }}
          >
            <Text style={{ fontWeight: '700' }}>Financial Integrity Lock: </Text>
            Approving this period locks all underlying attendance rows, preventing
            modifications or new correction requests without an explicit manager reopen.
          </Text>
        </View>
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
  banner: { borderWidth: 1, padding: 12, gap: 4 },
  bannerTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statBox: { width: '48%', borderWidth: 1, padding: 10, gap: 2 },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
});
