import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowRight,
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  Clock,
  Plus,
  ShieldCheck,
  UserCheck,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSLoading } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import type {
  BlackoutPeriodRecord,
  LeaveRequestRecord,
  LeaveTabKey,
} from '../types';
import {
  extractArray,
  extractTotalCount,
  formatShortDate,
  getStaffDisplayName,
} from '../utils';

export interface LeaveOverviewTabProps {
  requestsData?: unknown;
  approvalsData?: unknown;
  blackoutData?: unknown;
  isLoading?: boolean;
  onOpenApplyModal: () => void;
  onNavigateTab: (tab: LeaveTabKey) => void;
  canApprove?: boolean;
  canManage?: boolean;
}

export function LeaveOverviewTab({
  requestsData,
  approvalsData,
  blackoutData,
  isLoading = false,
  onOpenApplyModal,
  onNavigateTab,
  canApprove = false,
  canManage = false,
}: LeaveOverviewTabProps) {
  const theme = useSmsTheme();

  if (isLoading) {
    return <SMSLoading label="Loading leave overview metrics..." />;
  }

  const approvalsList = extractArray<LeaveRequestRecord>(approvalsData);
  const recentRequests = extractArray<LeaveRequestRecord>(requestsData);
  const blackoutPeriods = extractArray<BlackoutPeriodRecord>(blackoutData);

  const pendingCount = extractTotalCount(approvalsData, approvalsList.length);
  const totalRequestsCount = extractTotalCount(
    requestsData,
    recentRequests.length,
  );
  const activeBlackoutCount = blackoutPeriods.filter(
    (b) => b.isActive ?? true,
  ).length;

  const todayStr = new Date().toISOString().slice(0, 10);
  const onLeaveToday = recentRequests.filter(
    (r) =>
      r.status === 'approved' &&
      (r.startDate ?? '').slice(0, 10) <= todayStr &&
      (r.endDate ?? '').slice(0, 10) >= todayStr,
  );

  const kpis: {
    key: string;
    label: string;
    value: number;
    caption: string;
    icon: typeof Clock;
    color: string;
    bg: string;
    tab: LeaveTabKey;
  }[] = [
    {
      key: 'pending',
      label: 'Pending Approvals',
      value: pendingCount,
      caption: pendingCount > 0 ? 'Needs attention' : 'All reviewed',
      icon: Clock,
      color: theme.colors.warning,
      bg: theme.colors.warningSoft,
      tab: 'approvals',
    },
    {
      key: 'onLeave',
      label: 'Staff On Leave Today',
      value: onLeaveToday.length,
      caption: 'Active absences',
      icon: UserCheck,
      color: theme.colors.info,
      bg: theme.colors.infoSoft,
      tab: 'calendar',
    },
    {
      key: 'blackouts',
      label: 'Active Blackouts',
      value: activeBlackoutCount,
      caption: 'Peak windows',
      icon: CalendarOff,
      color: theme.colors.danger,
      bg: theme.colors.dangerSoft,
      tab: 'blackout',
    },
    {
      key: 'totalRequests',
      label: 'Total Requests',
      value: totalRequestsCount,
      caption: 'Calendar cycle',
      icon: CalendarDays,
      color: theme.colors.success,
      bg: theme.colors.successSoft,
      tab: 'requests',
    },
  ];

  return (
    <View testID="leave-overview-tab" style={styles.container}>
      <View style={styles.kpiGrid}>
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <Pressable
              key={item.key}
              testID={`leave-kpi-${item.key}`}
              style={styles.kpiCell}
              onPress={() => onNavigateTab(item.tab)}
            >
              <SMSCard style={styles.kpiCard}>
                <View style={styles.kpiTop}>
                  <Text
                    numberOfLines={2}
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: 11,
                      fontWeight: '600',
                      flex: 1,
                    }}
                  >
                    {item.label}
                  </Text>
                  <View
                    style={[
                      styles.kpiIcon,
                      {
                        backgroundColor: item.bg,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    <Icon size={15} color={item.color} />
                  </View>
                </View>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: 22,
                    fontWeight: '800',
                  }}
                >
                  {item.value}
                </Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                  {item.caption}
                </Text>
              </SMSCard>
            </Pressable>
          );
        })}
      </View>

      <SMSCard style={styles.quickCard}>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: 14,
            fontWeight: '700',
          }}
        >
          Quick Actions
        </Text>
        <View style={styles.quickRow}>
          <View style={styles.quickItem}>
            <SMSButton
              testID="leave-overview-apply-btn"
              title="Apply for Leave"
              variant="primary"
              size="sm"
              fullWidth
              leftIcon={<Plus size={14} color="#FFFFFF" />}
              onPress={onOpenApplyModal}
            />
          </View>
          {canApprove ? (
            <View style={styles.quickItem}>
              <SMSButton
                testID="leave-overview-queue-btn"
                title={`Queue (${pendingCount})`}
                variant="outline"
                size="sm"
                fullWidth
                leftIcon={<Clock size={14} color={theme.colors.warning} />}
                onPress={() => onNavigateTab('approvals')}
              />
            </View>
          ) : null}
          {canManage ? (
            <View style={styles.quickItem}>
              <SMSButton
                testID="leave-overview-balances-btn"
                title="Balances"
                variant="outline"
                size="sm"
                fullWidth
                leftIcon={<ShieldCheck size={14} color={theme.colors.primary} />}
                onPress={() => onNavigateTab('balances')}
              />
            </View>
          ) : null}
        </View>
      </SMSCard>

      <SMSCard style={styles.widgetCard}>
        <View style={styles.widgetHeader}>
          <View style={styles.widgetTitleRow}>
            <Clock size={15} color={theme.colors.warning} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 14,
                fontWeight: '700',
              }}
            >
              Pending Leave Requests
            </Text>
          </View>
          <SMSButton
            title="View all"
            variant="ghost"
            size="sm"
            rightIcon={<ArrowRight size={13} color={theme.colors.primary} />}
            onPress={() => onNavigateTab('approvals')}
          />
        </View>

        {approvalsList.length > 0 ? (
          <View style={styles.widgetList}>
            {approvalsList.slice(0, 4).map((req) => (
              <View
                key={req.id}
                style={[
                  styles.widgetRow,
                  {
                    backgroundColor: theme.colors.cardHover,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={styles.widgetInfo}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 13,
                      fontWeight: '700',
                    }}
                  >
                    {getStaffDisplayName(req.staff)}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {req.leaveType?.name || 'Leave'} •{' '}
                    {req.totalDays ?? req.durationDays ?? 0} day(s) •{' '}
                    {formatShortDate(req.startDate)}
                  </Text>
                </View>
                <SMSBadge label="Pending" variant="warning" size="sm" />
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyWidget}>
            <CheckCircle2 size={24} color={theme.colors.success} />
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              No pending approvals. All caught up!
            </Text>
          </View>
        )}
      </SMSCard>

      <SMSCard style={styles.widgetCard}>
        <View style={styles.widgetHeader}>
          <View style={styles.widgetTitleRow}>
            <UserCheck size={15} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 14,
                fontWeight: '700',
              }}
            >
              Staff On Leave Today
            </Text>
          </View>
          <SMSButton
            title="Calendar"
            variant="ghost"
            size="sm"
            rightIcon={<ArrowRight size={13} color={theme.colors.primary} />}
            onPress={() => onNavigateTab('calendar')}
          />
        </View>

        {onLeaveToday.length > 0 ? (
          <View style={styles.widgetList}>
            {onLeaveToday.map((req) => (
              <View
                key={req.id}
                style={[
                  styles.widgetRow,
                  {
                    backgroundColor: theme.colors.cardHover,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={styles.widgetInfo}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 13,
                      fontWeight: '700',
                    }}
                  >
                    {getStaffDisplayName(req.staff)}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {req.leaveType?.name || 'Leave'} • Until{' '}
                    {formatShortDate(req.endDate)}
                  </Text>
                </View>
                <SMSBadge
                  label={req.isHalfDay ? 'Half Day' : 'Full Day'}
                  variant="primary"
                  size="sm"
                />
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyWidget}>
            <UserCheck size={24} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              All scheduled staff are available today.
            </Text>
          </View>
        )}
      </SMSCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCell: { width: '48%' },
  kpiCard: { gap: 4 },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
  },
  kpiIcon: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickCard: { gap: 10 },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickItem: { width: '48%' },
  widgetCard: { gap: 10 },
  widgetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  widgetTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  widgetList: { gap: 8 },
  widgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  widgetInfo: { flex: 1, gap: 2 },
  emptyWidget: { alignItems: 'center', paddingVertical: 14, gap: 6 },
});
