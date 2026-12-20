import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CalendarCheck,
  CalendarDays,
  Clock,
  Copy,
  Palmtree,
  Plus,
  ShieldAlert,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSLoading } from '@/components/feedback';
import { SMSCard } from '@/components/ui';
import type {
  SchedulingOverviewResponse,
  SchedulingTabKey,
} from '../types';

export interface SchedulingOverviewTabProps {
  overview: SchedulingOverviewResponse | null;
  loading?: boolean;
  canCreate?: boolean;
  onNavigateTab: (tab: SchedulingTabKey) => void;
  onOpenOverrideModal: () => void;
  onOpenBlockModal: () => void;
  onOpenCopyModal: () => void;
}

const BRANCH_BAR_COLORS = ['#7E22CE', '#06B6D4', '#F43F5E', '#F59E0B', '#10B981'];

export function SchedulingOverviewTab({
  overview,
  loading = false,
  canCreate = true,
  onNavigateTab,
  onOpenOverrideModal,
  onOpenBlockModal,
  onOpenCopyModal,
}: SchedulingOverviewTabProps) {
  const theme = useSmsTheme();

  if (loading && !overview) {
    return <SMSLoading label="Loading staff scheduling overview..." />;
  }

  const kpis = overview?.kpis ?? {
    totalActiveStaff: 0,
    scheduledToday: 0,
    currentlyWorking: 0,
    onDayOffToday: 0,
    overridesTodayCount: 0,
    blockedTimeTodayCount: 0,
    upcomingChangesCount: 0,
  };

  const kpiCards = [
    {
      key: 'total',
      label: 'Total Staff',
      value: kpis.totalActiveStaff,
      icon: Users,
      color: theme.colors.primary,
      bg: theme.colors.primarySoft,
    },
    {
      key: 'scheduled',
      label: 'Scheduled Today',
      value: kpis.scheduledToday,
      icon: CalendarCheck,
      color: theme.colors.success,
      bg: theme.colors.successSoft,
    },
    {
      key: 'working',
      label: 'Working Now',
      value: kpis.currentlyWorking,
      icon: Clock,
      color: theme.colors.info,
      bg: theme.colors.infoSoft,
    },
    {
      key: 'off',
      label: 'On Day Off',
      value: kpis.onDayOffToday,
      icon: Palmtree,
      color: theme.colors.warning,
      bg: theme.colors.warningSoft,
    },
    {
      key: 'overrides',
      label: 'Overrides',
      value: kpis.overridesTodayCount,
      icon: AlertTriangle,
      color: theme.colors.gold,
      bg: theme.colors.goldSoft,
    },
    {
      key: 'blocked',
      label: 'Blocked Time',
      value: kpis.blockedTimeTodayCount,
      icon: ShieldAlert,
      color: theme.colors.danger,
      bg: theme.colors.dangerSoft,
    },
  ];

  const branchCoverage = (overview?.branchCoverage ?? []).map((b, idx) => ({
    id: b.branchId,
    name: b.branchName,
    percent:
      b.coveragePercent ??
      (b.totalStaff > 0 && kpis.totalActiveStaff > 0
        ? Math.round((b.totalStaff / kpis.totalActiveStaff) * 100)
        : 0),
    color: BRANCH_BAR_COLORS[idx % BRANCH_BAR_COLORS.length]!,
  }));

  const trendData = overview?.availabilityTrend ?? [
    { day: 'Mon', working: 0, onLeave: 0 },
    { day: 'Tue', working: 0, onLeave: 0 },
    { day: 'Wed', working: 0, onLeave: 0 },
    { day: 'Thu', working: 0, onLeave: 0 },
    { day: 'Fri', working: 0, onLeave: 0 },
    { day: 'Sat', working: 0, onLeave: 0 },
    { day: 'Sun', working: 0, onLeave: 0 },
  ];

  const maxCapacity = Math.max(kpis.totalActiveStaff, 1);
  const hasStaff = kpis.totalActiveStaff > 0;

  const trendPoints = trendData.map((td, i) => {
    const x = 44 + i * 52;
    const ratio = Math.min(1, Math.max(0, td.working / maxCapacity));
    const y = 115 - ratio * 92;
    return { x, y, day: td.day };
  });

  const pathD = trendPoints.reduce((acc, pt, i) => {
    if (i === 0) return `M ${pt.x},${pt.y}`;
    const prev = trendPoints[i - 1]!;
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx},${prev.y} ${cx},${pt.y} ${pt.x},${pt.y}`;
  }, '');

  const areaD =
    trendPoints.length > 0
      ? `${pathD} L ${trendPoints[trendPoints.length - 1]!.x},115 L ${trendPoints[0]!.x},115 Z`
      : '';

  const recentOverrides = overview?.recentOverrides ?? [];

  return (
    <View testID="scheduling-overview-tab" style={styles.container}>
      {/* 1. Top KPI Grid (2 columns on mobile) */}
      <View style={styles.kpiGrid}>
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <SMSCard key={kpi.key} style={styles.kpiCard}>
              <View
                style={[
                  styles.kpiIconBox,
                  { backgroundColor: kpi.bg, borderRadius: theme.radius.md },
                ]}
              >
                <Icon size={18} color={kpi.color} />
              </View>
              <View style={styles.kpiMeta}>
                <Text
                  numberOfLines={1}
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: 10,
                    fontWeight: '700',
                    textTransform: 'uppercase',
                  }}
                >
                  {kpi.label}
                </Text>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: 20,
                    fontWeight: '800',
                  }}
                >
                  {kpi.value}
                </Text>
              </View>
            </SMSCard>
          );
        })}
      </View>

      {/* 2. Branch Coverage */}
      <SMSCard style={styles.card}>
        <View style={styles.cardHeader}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 14,
              fontWeight: '700',
            }}
          >
            Branch Coverage
          </Text>
          <Text
            style={{
              color: theme.colors.primary,
              fontSize: 11,
              fontWeight: '700',
            }}
          >
            {branchCoverage.length} Registered
          </Text>
        </View>

        {branchCoverage.length > 0 ? (
          <View style={styles.coverageList}>
            {branchCoverage.map((branch) => (
              <View key={branch.id} style={styles.coverageItem}>
                <View style={styles.coverageRow}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    {branch.name}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {branch.percent}%
                  </Text>
                </View>
                <View
                  style={[
                    styles.track,
                    { backgroundColor: theme.colors.cardHover },
                  ]}
                >
                  <View
                    style={[
                      styles.fill,
                      {
                        backgroundColor: branch.color,
                        width: `${Math.max(4, Math.min(100, branch.percent))}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            No branch coverage data available for the selected view.
          </Text>
        )}
      </SMSCard>

      {/* 3. Staff Availability Trend (7-day SVG chart) */}
      <SMSCard style={styles.card}>
        <View style={styles.cardHeader}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 14,
              fontWeight: '700',
            }}
          >
            Staff Availability Trend
          </Text>
          <View style={styles.legendRow}>
            <View style={styles.legendDotRow}>
              <View
                style={[styles.dot, { backgroundColor: theme.colors.primary }]}
              />
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Working
              </Text>
            </View>
          </View>
        </View>

        {hasStaff ? (
          <View style={styles.chartWrap}>
            <Svg width="100%" height={145} viewBox="0 0 380 140">
              <Defs>
                <LinearGradient id="schedTrendGrad" x1="0" y1="0" x2="0" y2="1">
                  <Stop
                    offset="0%"
                    stopColor={theme.colors.primary}
                    stopOpacity="0.28"
                  />
                  <Stop
                    offset="100%"
                    stopColor={theme.colors.primary}
                    stopOpacity="0.0"
                  />
                </LinearGradient>
              </Defs>

              {[115, 84, 53, 22].map((yVal, idx) => (
                <G key={yVal}>
                  <Line
                    x1="28"
                    y1={yVal}
                    x2="365"
                    y2={yVal}
                    stroke={theme.colors.borderSubtle}
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  <SvgText
                    x="20"
                    y={yVal + 3}
                    fontSize="9"
                    fill={theme.colors.textMuted}
                    textAnchor="end"
                  >
                    {Math.round((maxCapacity / 3) * (3 - idx))}
                  </SvgText>
                </G>
              ))}

              {pathD ? (
                <>
                  <Path d={areaD} fill="url(#schedTrendGrad)" />
                  <Path
                    d={pathD}
                    fill="none"
                    stroke={theme.colors.primary}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </>
              ) : null}

              {trendPoints.map((pt) => (
                <G key={pt.day}>
                  <Circle
                    cx={pt.x}
                    cy={pt.y}
                    r="3.5"
                    fill={theme.colors.card}
                    stroke={theme.colors.primary}
                    strokeWidth="2"
                  />
                  <SvgText
                    x={pt.x}
                    y="133"
                    fontSize="10"
                    fill={theme.colors.textSecondary}
                    textAnchor="middle"
                  >
                    {pt.day}
                  </SvgText>
                </G>
              ))}
            </Svg>
          </View>
        ) : (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            No staff availability trend recorded yet.
          </Text>
        )}
      </SMSCard>

      {/* 4. Upcoming Changes */}
      <SMSCard style={styles.card}>
        <View style={styles.cardHeader}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 14,
              fontWeight: '700',
            }}
          >
            Upcoming Changes
          </Text>
          <Pressable
            onPress={() => onNavigateTab('overrides')}
            style={styles.viewAllRow}
          >
            <Text
              style={{
                color: theme.colors.primary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              View All
            </Text>
            <ArrowRight size={13} color={theme.colors.primary} />
          </Pressable>
        </View>

        {recentOverrides.length > 0 ? (
          <View style={styles.changesList}>
            {recentOverrides.slice(0, 3).map((item) => (
              <View
                key={item.id}
                style={[
                  styles.changeRow,
                  {
                    backgroundColor: theme.colors.cardHover,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <CalendarDays size={16} color={theme.colors.primary} />
                <View style={styles.changeText}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {item.staffName} – {item.type.replace(/_/g, ' ')}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {item.date ?? item.overrideDate ?? 'Today'} ·{' '}
                    {item.startTime && item.endTime
                      ? `${item.startTime} – ${item.endTime}`
                      : item.reason ?? 'Exception'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            No upcoming schedule exceptions or shift changes recorded.
          </Text>
        )}
      </SMSCard>

      {/* 5. Quick Actions 2x2 Grid */}
      <SMSCard style={styles.card}>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: 14,
            fontWeight: '700',
          }}
        >
          Quick Actions
        </Text>
        <View style={styles.quickGrid}>
          {canCreate ? (
            <>
              <Pressable
                testID="quick-action-add-override"
                onPress={onOpenOverrideModal}
                style={[
                  styles.quickTile,
                  {
                    backgroundColor: theme.colors.cardHover,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.lg,
                  },
                ]}
              >
                <Plus size={16} color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  Add Override
                </Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                  One-off shifts
                </Text>
              </Pressable>

              <Pressable
                testID="quick-action-block-time"
                onPress={onOpenBlockModal}
                style={[
                  styles.quickTile,
                  {
                    backgroundColor: theme.colors.cardHover,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.lg,
                  },
                ]}
              >
                <ShieldAlert size={16} color={theme.colors.danger} />
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  Block Time
                </Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                  Meetings & training
                </Text>
              </Pressable>

              <Pressable
                testID="quick-action-copy-schedule"
                onPress={onOpenCopyModal}
                style={[
                  styles.quickTile,
                  {
                    backgroundColor: theme.colors.cardHover,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.lg,
                  },
                ]}
              >
                <Copy size={16} color={theme.colors.success} />
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  Copy Schedule
                </Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                  Duplicate week
                </Text>
              </Pressable>
            </>
          ) : null}

          <Pressable
            testID="quick-action-view-calendar"
            onPress={() => onNavigateTab('weekly')}
            style={[
              styles.quickTile,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Calendar size={16} color={theme.colors.info} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              View Calendar
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
              Weekly roster
            </Text>
          </Pressable>
        </View>
      </SMSCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  kpiIconBox: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiMeta: { flex: 1, gap: 2 },
  card: { gap: 12 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  coverageList: { gap: 10 },
  coverageItem: { gap: 5 },
  coverageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  track: { height: 7, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legendDotRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  chartWrap: { alignItems: 'center' },
  viewAllRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  changesList: { gap: 8 },
  changeRow: {
    borderWidth: 1,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  changeText: { flex: 1, gap: 2 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickTile: {
    width: '48%',
    flexGrow: 1,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
});
