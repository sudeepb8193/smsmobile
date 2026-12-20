import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FileText,
  QrCode,
  ShieldCheck,
  TrendingUp,
  Users,
  UserX,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import { SMSAvatar, SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import type {
  AttendanceOverviewResponse,
  AttendanceTabKey,
  CurrentlyCheckedInResponse,
} from '../types';
import { formatTimeIso } from '../utils';

export interface AttendanceOverviewTabProps {
  overviewData?: AttendanceOverviewResponse | null;
  currentlyInData?: CurrentlyCheckedInResponse | null;
  isLoading?: boolean;
  onNavigateTab: (tab: AttendanceTabKey) => void;
  onOpenManualEntry: () => void;
  canCreate?: boolean;
}

export function AttendanceOverviewTab({
  overviewData,
  currentlyInData,
  isLoading = false,
  onNavigateTab,
  onOpenManualEntry,
  canCreate = false,
}: AttendanceOverviewTabProps) {
  const theme = useSmsTheme();

  if (isLoading && !overviewData) {
    return <SMSLoading label="Loading attendance metrics..." />;
  }

  const metrics = overviewData;
  const currentlyIn = currentlyInData?.data ?? [];
  const punctuality = metrics?.punctualityRate ?? 100;

  const statCards: {
    key: string;
    label: string;
    value: number;
    icon: typeof Users;
    color: string;
    bg: string;
    badge?: string;
    actionTab?: AttendanceTabKey;
  }[] = [
    {
      key: 'totalStaff',
      label: 'Total Staff',
      value: metrics?.totalStaff ?? 0,
      icon: Users,
      color: theme.colors.primary,
      bg: theme.colors.primarySoft,
    },
    {
      key: 'currentlyCheckedIn',
      label: 'Currently In',
      value: metrics?.currentlyCheckedIn ?? 0,
      icon: Clock,
      color: theme.colors.success,
      bg: theme.colors.successSoft,
      badge: 'Live',
    },
    {
      key: 'presentToday',
      label: 'Present Today',
      value: metrics?.presentToday ?? 0,
      icon: CheckCircle2,
      color: theme.colors.success,
      bg: theme.colors.successSoft,
    },
    {
      key: 'lateToday',
      label: 'Late Arrivals',
      value: metrics?.lateToday ?? 0,
      icon: AlertTriangle,
      color: theme.colors.warning,
      bg: theme.colors.warningSoft,
    },
    {
      key: 'absentToday',
      label: 'Absent',
      value: metrics?.absentToday ?? 0,
      icon: UserX,
      color: theme.colors.danger,
      bg: theme.colors.dangerSoft,
    },
    {
      key: 'onLeaveToday',
      label: 'On Leave',
      value: metrics?.onLeaveToday ?? 0,
      icon: CalendarCheck,
      color: theme.colors.info,
      bg: theme.colors.infoSoft,
    },
    {
      key: 'pendingCorrections',
      label: 'Pending Corrections',
      value: metrics?.pendingCorrections ?? 0,
      icon: FileText,
      color: theme.colors.warning,
      bg: theme.colors.warningSoft,
      actionTab: 'corrections',
    },
    {
      key: 'pendingApprovals',
      label: 'Pending Approvals',
      value: metrics?.pendingApprovals ?? 0,
      icon: ShieldCheck,
      color: theme.colors.primary,
      bg: theme.colors.primarySoft,
      actionTab: 'approvals',
    },
  ];

  return (
    <View testID="attendance-overview-tab" style={styles.container}>
      <View style={styles.kpiGrid}>
        {statCards.map((card) => {
          const Icon = card.icon;
          const content = (
            <SMSCard style={styles.kpiCard}>
              <View style={styles.kpiHeader}>
                <Text
                  numberOfLines={2}
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: 11,
                    fontWeight: '600',
                    flex: 1,
                  }}
                >
                  {card.label}
                </Text>
                <View
                  style={[
                    styles.kpiIcon,
                    { backgroundColor: card.bg, borderRadius: theme.radius.md },
                  ]}
                >
                  <Icon size={16} color={card.color} />
                </View>
              </View>
              <View style={styles.kpiBottom}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: 22,
                    fontWeight: '800',
                  }}
                >
                  {card.value}
                </Text>
                {card.badge ? (
                  <SMSBadge
                    label={card.badge}
                    variant="success"
                    size="sm"
                    showDot
                  />
                ) : null}
              </View>
            </SMSCard>
          );

          if (card.actionTab) {
            return (
              <Pressable
                key={card.key}
                testID={`overview-kpi-${card.key}`}
                style={styles.kpiCell}
                onPress={() => onNavigateTab(card.actionTab!)}
              >
                {content}
              </Pressable>
            );
          }
          return (
            <View
              key={card.key}
              testID={`overview-kpi-${card.key}`}
              style={styles.kpiCell}
            >
              {content}
            </View>
          );
        })}
      </View>

      <View style={styles.metricsRow}>
        <SMSCard style={styles.metricCard}>
          <View style={styles.sectionHeader}>
            <TrendingUp size={15} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.primary,
                fontSize: 11,
                fontWeight: '800',
                textTransform: 'uppercase',
              }}
            >
              Punctuality Index
            </Text>
          </View>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 28,
              fontWeight: '800',
              marginTop: 4,
            }}
          >
            {punctuality}%
          </Text>
          <Text
            style={{
              color: theme.colors.textSecondary,
              fontSize: 11,
              marginTop: 2,
            }}
          >
            On-time arrival rate against scheduled shift grace thresholds.
          </Text>
          <View
            style={[
              styles.progressTrack,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
              },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(100, Math.max(0, punctuality))}%`,
                  backgroundColor: theme.colors.primary,
                },
              ]}
            />
          </View>
        </SMSCard>

        <SMSCard style={styles.metricCard}>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: 11,
              fontWeight: '800',
              textTransform: 'uppercase',
            }}
          >
            Daily Hours Recorded
          </Text>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 26,
              fontWeight: '800',
              marginTop: 4,
            }}
          >
            {metrics?.totalWorkedHoursToday || '0h 0m'}
          </Text>
          <Text
            style={{
              color: theme.colors.textSecondary,
              fontSize: 11,
              marginTop: 2,
            }}
          >
            Cumulative worked time across branch roster today.
          </Text>
          <Text
            style={{
              color: theme.colors.primary,
              fontSize: 12,
              fontWeight: '700',
              marginTop: 8,
            }}
          >
            Overtime: {metrics?.totalOvertimeHoursToday || '0h 0m'}
          </Text>
        </SMSCard>
      </View>

      <SMSCard>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: 11,
            fontWeight: '800',
            textTransform: 'uppercase',
            marginBottom: 10,
          }}
        >
          Quick Actions
        </Text>
        <View style={styles.quickGrid}>
          <View style={styles.quickBtnWrap}>
            <SMSButton
              testID="overview-quick-kiosk"
              title="Kiosk Mode"
              variant="secondary"
              size="sm"
              fullWidth
              leftIcon={<QrCode size={15} color={theme.colors.primary} />}
              onPress={() => onNavigateTab('kiosk')}
            />
          </View>
          {canCreate ? (
            <View style={styles.quickBtnWrap}>
              <SMSButton
                testID="overview-quick-manual"
                title="Manual Entry"
                variant="primary"
                size="sm"
                fullWidth
                onPress={onOpenManualEntry}
              />
            </View>
          ) : null}
          <View style={styles.quickBtnWrap}>
            <SMSButton
              testID="overview-quick-daily"
              title="Daily Roster"
              variant="outline"
              size="sm"
              fullWidth
              onPress={() => onNavigateTab('daily')}
            />
          </View>
          <View style={styles.quickBtnWrap}>
            <SMSButton
              testID="overview-quick-reports"
              title="Monthly Rollup"
              variant="outline"
              size="sm"
              fullWidth
              onPress={() => onNavigateTab('reports')}
            />
          </View>
        </View>
      </SMSCard>

      <SMSCard style={styles.liveCard}>
        <View style={styles.liveHeader}>
          <View style={styles.liveTitleWrap}>
            <View
              style={[
                styles.liveDot,
                { backgroundColor: theme.colors.success },
              ]}
            />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 15,
                fontWeight: '700',
              }}
            >
              Live Currently Checked-In ({currentlyIn.length})
            </Text>
          </View>
          <SMSButton
            title="Daily View"
            variant="ghost"
            size="sm"
            rightIcon={<ArrowRight size={14} color={theme.colors.primary} />}
            onPress={() => onNavigateTab('daily')}
          />
        </View>

        {currentlyIn.length === 0 ? (
          <SMSEmptyState
            title="No staff currently checked in"
            description="Employees who clock in via mobile, kiosk, or manual entry will appear here in real time."
          />
        ) : (
          <View style={styles.liveList}>
            {currentlyIn.map((item) => (
              <View
                key={item.attendanceId}
                testID={`live-checked-in-${item.staffId}`}
                style={[
                  styles.liveRow,
                  {
                    backgroundColor: theme.colors.cardHover,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.lg,
                  },
                ]}
              >
                <SMSAvatar
                  name={item.fullName}
                  uri={item.profilePhotoUrl}
                  size="sm"
                />
                <View style={styles.liveInfo}>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 13,
                      fontWeight: '700',
                    }}
                  >
                    {item.fullName}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    In since {formatTimeIso(item.checkInAt)}
                  </Text>
                </View>
                <View style={styles.liveRight}>
                  <Text
                    style={{
                      color: theme.colors.success,
                      fontSize: 13,
                      fontWeight: '800',
                    }}
                  >
                    {item.currentDurationFormatted}
                  </Text>
                  <SMSBadge
                    label={item.status.toUpperCase()}
                    variant={item.status === 'late' ? 'warning' : 'success'}
                    size="sm"
                  />
                </View>
              </View>
            ))}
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
  kpiCard: { gap: 8 },
  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
  },
  kpiIcon: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricsRow: { gap: 10 },
  metricCard: { gap: 2 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progressTrack: {
    height: 8,
    borderRadius: 99,
    borderWidth: 1,
    overflow: 'hidden',
    marginTop: 10,
  },
  progressFill: { height: '100%', borderRadius: 99 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickBtnWrap: { width: '48%' },
  liveCard: { gap: 10 },
  liveHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  liveTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  liveList: { gap: 8 },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  liveInfo: { flex: 1, gap: 2 },
  liveRight: { alignItems: 'flex-end', gap: 4 },
});
