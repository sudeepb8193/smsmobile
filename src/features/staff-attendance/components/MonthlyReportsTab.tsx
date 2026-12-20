import { StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  RefreshCw,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown } from '@/components/forms';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import { SMSAvatar, SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import type { MonthlySummaryResponse } from '../types';
import {
  ATTENDANCE_MONTH_OPTIONS,
  ATTENDANCE_YEAR_OPTIONS,
  formatTimeIso,
} from '../utils';

export interface MonthlyReportsTabProps {
  data?: MonthlySummaryResponse | null;
  isLoading?: boolean;
  selectedYear: number;
  selectedMonth: number;
  onYearChange: (year: number) => void;
  onMonthChange: (month: number) => void;
  onRecalculate: () => void;
  onExportCsv: () => void;
  isRecalculating?: boolean;
  canManage?: boolean;
  canExport?: boolean;
}

export function MonthlyReportsTab({
  data,
  isLoading = false,
  selectedYear,
  selectedMonth,
  onYearChange,
  onMonthChange,
  onRecalculate,
  onExportCsv,
  isRecalculating = false,
  canManage = false,
  canExport = false,
}: MonthlyReportsTabProps) {
  const theme = useSmsTheme();

  const summaries = data?.data ?? [];
  const isFinal = Boolean(data?.isFinal);
  const statusLabel =
    data?.statusLabel || 'Provisional — Pending final period approval';

  return (
    <View testID="monthly-reports-tab" style={styles.container}>
      <SMSCard style={styles.controlsCard}>
        <View style={styles.filterRow}>
          <View style={styles.monthCol}>
            <SMSDropdown
              testID="reports-month-select"
              label="Month"
              options={ATTENDANCE_MONTH_OPTIONS}
              value={String(selectedMonth)}
              onChange={(val) => onMonthChange(Number(val))}
            />
          </View>
          <View style={styles.yearCol}>
            <SMSDropdown
              testID="reports-year-select"
              label="Year"
              options={ATTENDANCE_YEAR_OPTIONS}
              value={String(selectedYear)}
              onChange={(val) => onYearChange(Number(val))}
            />
          </View>
        </View>

        {summaries[0]?.generatedAt ? (
          <View style={styles.generatedRow}>
            <Clock size={12} color={theme.colors.textMuted} />
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Generated as of {formatTimeIso(summaries[0].generatedAt)}
            </Text>
          </View>
        ) : null}

        {canManage || canExport ? (
          <View style={styles.actionRow}>
            {canManage ? (
              <SMSButton
                testID="reports-recalculate-btn"
                title={isRecalculating ? 'Recalculating...' : 'Recalculate'}
                variant="secondary"
                size="sm"
                loading={isRecalculating}
                leftIcon={<RefreshCw size={14} color={theme.colors.primary} />}
                onPress={onRecalculate}
                style={styles.flexBtn}
              />
            ) : null}
            {canExport ? (
              <SMSButton
                testID="reports-export-csv-btn"
                title="Export CSV"
                variant="primary"
                size="sm"
                leftIcon={<FileSpreadsheet size={14} color="#FFFFFF" />}
                onPress={onExportCsv}
                style={styles.flexBtn}
              />
            ) : null}
          </View>
        ) : null}
      </SMSCard>

      <View
        style={[
          styles.banner,
          {
            backgroundColor: isFinal
              ? theme.colors.successSoft
              : theme.colors.warningSoft,
            borderColor: isFinal ? theme.colors.success : theme.colors.warning,
            borderRadius: theme.radius.lg,
          },
        ]}
      >
        <View style={styles.bannerLeft}>
          {isFinal ? (
            <CheckCircle2 size={16} color={theme.colors.success} />
          ) : (
            <AlertTriangle size={16} color={theme.colors.warning} />
          )}
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 12,
              fontWeight: '600',
              flex: 1,
            }}
          >
            {statusLabel}
          </Text>
        </View>
        <SMSBadge
          label={isFinal ? 'FINAL' : 'PROVISIONAL'}
          variant={isFinal ? 'success' : 'warning'}
          size="sm"
        />
      </View>

      {isLoading && summaries.length === 0 ? (
        <SMSLoading label="Loading monthly attendance rollup..." />
      ) : summaries.length === 0 ? (
        <SMSEmptyState
          title="No monthly attendance summary found"
          description="Recalculate or select another month or branch to view precomputed rollups."
        />
      ) : (
        <View style={styles.list}>
          {summaries.map((row) => (
            <SMSCard
              key={row.id}
              testID={`monthly-report-row-${row.staffId}`}
              style={styles.rowCard}
            >
              <View style={styles.rowTop}>
                <SMSAvatar
                  name={row.fullName}
                  uri={row.profilePhotoUrl}
                  size="sm"
                />
                <View style={styles.identity}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 14,
                      fontWeight: '700',
                    }}
                  >
                    {row.fullName}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {row.employeeCode} • {row.designation}
                  </Text>
                </View>
                <SMSBadge
                  label={row.isFinal ? 'Locked Final' : 'Provisional'}
                  variant={row.isFinal ? 'success' : 'warning'}
                  size="sm"
                />
              </View>

              <View
                style={[
                  styles.statsGrid,
                  {
                    backgroundColor: theme.colors.cardHover,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={styles.statCell}>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                    Working
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 13,
                      fontWeight: '700',
                    }}
                  >
                    {row.totalWorkingDays}d
                  </Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                    Present
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.success,
                      fontSize: 13,
                      fontWeight: '700',
                    }}
                  >
                    {row.totalPresentDays}d
                  </Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                    Late / Absent
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.warning,
                      fontSize: 13,
                      fontWeight: '700',
                    }}
                  >
                    {row.totalLateDays}L / {row.totalAbsentDays}A
                  </Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                    Leave
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.info,
                      fontSize: 13,
                      fontWeight: '700',
                    }}
                  >
                    {row.totalLeaveDays}d
                  </Text>
                </View>
              </View>

              <View style={styles.hoursRow}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  Worked: {row.totalWorkedHoursFormatted}
                </Text>
                <Text
                  style={{
                    color: theme.colors.primary,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  Overtime: {row.totalOvertimeHoursFormatted}
                </Text>
              </View>
            </SMSCard>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  controlsCard: { gap: 10 },
  filterRow: { flexDirection: 'row', gap: 10 },
  monthCol: { flex: 1.4 },
  yearCol: { flex: 1 },
  generatedRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionRow: { flexDirection: 'row', gap: 10 },
  flexBtn: { flex: 1 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  bannerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  list: { gap: 10 },
  rowCard: { gap: 10 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  identity: { flex: 1, gap: 2 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  statCell: { width: '46%', gap: 2 },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
