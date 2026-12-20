import { StyleSheet, Text, View } from 'react-native';
import {
  Calendar,
  Download,
  Layers,
  TrendingDown,
  UserCheck,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown } from '@/components/forms';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import type {
  LeaveReportBreakdownRow,
  LeaveSummaryReportResponse,
} from '../types';
import { extractArray, LEAVE_YEAR_OPTIONS } from '../utils';

export interface LeaveReportsTabProps {
  reportData?: LeaveSummaryReportResponse | null;
  isLoading?: boolean;
  year: number;
  onYearChange: (year: number) => void;
  onExportCsv: () => void;
  isExporting?: boolean;
}

export function LeaveReportsTab({
  reportData,
  isLoading = false,
  year,
  onYearChange,
  onExportCsv,
  isExporting = false,
}: LeaveReportsTabProps) {
  const theme = useSmsTheme();

  const summary = reportData?.summary ?? {};
  const breakdown = extractArray<LeaveReportBreakdownRow>(reportData?.breakdown);

  const kpis = [
    {
      label: 'Total Leave Taken',
      value: `${summary.totalDaysTaken ?? 0}d`,
      caption: 'Approved days',
      icon: Calendar,
      color: theme.colors.info,
      bg: theme.colors.infoSoft,
    },
    {
      label: 'Paid Leave Days',
      value: `${summary.totalPaidDays ?? 0}d`,
      caption: 'Compensated',
      icon: Layers,
      color: theme.colors.success,
      bg: theme.colors.successSoft,
    },
    {
      label: 'Unpaid Leave Days',
      value: `${summary.totalUnpaidDays ?? 0}d`,
      caption: 'Payroll deduction',
      icon: TrendingDown,
      color: theme.colors.warning,
      bg: theme.colors.warningSoft,
    },
    {
      label: 'Staff Utilizing Leave',
      value: String(summary.employeesOnLeaveCount ?? 0),
      caption: 'With >= 1 day',
      icon: UserCheck,
      color: theme.colors.primary,
      bg: theme.colors.primarySoft,
    },
  ];

  return (
    <View testID="leave-reports-tab" style={styles.container}>
      <SMSCard style={styles.controlsCard}>
        <View style={styles.controlsRow}>
          <View style={styles.yearCol}>
            <SMSDropdown
              testID="reports-leave-year-select"
              label="Calendar Year"
              options={LEAVE_YEAR_OPTIONS}
              value={String(year)}
              onChange={(val) => onYearChange(Number(val))}
            />
          </View>
          <View style={styles.exportCol}>
            <SMSButton
              testID="leave-reports-export-btn"
              title="Export CSV Report"
              variant="outline"
              size="sm"
              loading={isExporting}
              leftIcon={<Download size={14} color={theme.colors.success} />}
              onPress={onExportCsv}
              fullWidth
            />
          </View>
        </View>
      </SMSCard>

      <View style={styles.kpiGrid}>
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <SMSCard key={item.label} style={styles.kpiCard}>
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
                  <Icon size={14} color={item.color} />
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
          );
        })}
      </View>

      <Text
        style={{
          color: theme.colors.textMuted,
          fontSize: 11,
          fontWeight: '800',
          textTransform: 'uppercase',
        }}
      >
        Leave Utilization by Category
      </Text>

      {isLoading ? (
        <SMSLoading label="Loading leave utilization report..." />
      ) : breakdown.length > 0 ? (
        <View style={styles.list}>
          {breakdown.map((row) => (
            <SMSCard
              key={row.leaveTypeId ?? row.code}
              testID={`leave-report-row-${row.code}`}
              style={styles.rowCard}
            >
              <View style={styles.rowTop}>
                <View style={styles.identity}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 14,
                      fontWeight: '700',
                    }}
                  >
                    {row.name}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Code: {row.code}
                  </Text>
                </View>
                <SMSBadge
                  label={row.isPaid ? 'Paid' : 'Unpaid'}
                  variant={row.isPaid ? 'success' : 'neutral'}
                  size="sm"
                />
              </View>

              <View
                style={[
                  styles.metricsRow,
                  {
                    backgroundColor: theme.colors.cardHover,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={styles.metricCell}>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                    Requests
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 13,
                      fontWeight: '700',
                    }}
                  >
                    {row.totalRequests ?? 0}
                  </Text>
                </View>
                <View style={styles.metricCell}>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                    Total Days
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.primary,
                      fontSize: 13,
                      fontWeight: '800',
                    }}
                  >
                    {row.totalDays ?? 0}d
                  </Text>
                </View>
                <View style={styles.metricCell}>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                    Avg / Request
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: 13,
                      fontWeight: '700',
                    }}
                  >
                    {row.avgDaysPerRequest ? `${row.avgDaysPerRequest}d` : '—'}
                  </Text>
                </View>
              </View>
            </SMSCard>
          ))}
        </View>
      ) : (
        <SMSEmptyState
          title="No Report Data Available"
          description="Leave usage analytics will populate as staff submit and complete approved leaves."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  controlsCard: { gap: 8 },
  controlsRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  yearCol: { flex: 1 },
  exportCol: { flex: 1.4, paddingBottom: 4 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', gap: 4 },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
  },
  kpiIcon: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { gap: 10 },
  rowCard: { gap: 8 },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  identity: { flex: 1, gap: 2 },
  metricsRow: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  metricCell: { flex: 1, gap: 2 },
});
