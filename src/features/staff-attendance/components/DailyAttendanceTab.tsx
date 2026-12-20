import { StyleSheet, Text, View } from 'react-native';
import { Edit3, Lock, Plus } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDatePicker, SMSDropdown, SMSSearchInput } from '@/components/forms';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import {
  SMSAvatar,
  SMSBadge,
  SMSButton,
  SMSCard,
} from '@/components/ui';
import type { CorrectionModalTarget, DailyAttendanceRow } from '../types';
import {
  formatMinutesAsDuration,
  formatTimeIso,
  getAttendanceStatusBadge,
  parseYmd,
  toYmd,
} from '../utils';

export interface DailyAttendanceTabProps {
  rows: DailyAttendanceRow[];
  totalCount?: number;
  isLoading?: boolean;
  isFetchingNextPage?: boolean;
  hasNextPage?: boolean;
  onLoadMore?: () => void;
  selectedDate: string;
  onDateChange: (nextDate: string) => void;
  statusFilter: string;
  onStatusFilterChange: (nextStatus: string) => void;
  searchQuery: string;
  onSearchChange: (nextSearch: string) => void;
  onOpenManualEntry: () => void;
  onRequestCorrection: (target: CorrectionModalTarget) => void;
  canCreate?: boolean;
  canUpdate?: boolean;
}

export function DailyAttendanceTab({
  rows,
  totalCount = 0,
  isLoading = false,
  isFetchingNextPage = false,
  hasNextPage = false,
  onLoadMore,
  selectedDate,
  onDateChange,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchChange,
  onOpenManualEntry,
  onRequestCorrection,
  canCreate = false,
  canUpdate = false,
}: DailyAttendanceTabProps) {
  const theme = useSmsTheme();

  return (
    <View testID="daily-attendance-tab" style={styles.container}>
      <SMSCard style={styles.filterCard}>
        <View style={styles.filterRow}>
          <View style={styles.half}>
            <SMSDatePicker
              testID="daily-date-picker"
              label="Attendance Date"
              value={parseYmd(selectedDate)}
              onChange={(d) => onDateChange(toYmd(d))}
            />
          </View>
          <View style={styles.half}>
            <SMSDropdown
              testID="daily-status-filter"
              label="Status"
              value={statusFilter}
              onChange={onStatusFilterChange}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'present', label: 'Present' },
                { value: 'late', label: 'Late' },
                { value: 'early_exit', label: 'Early Exit' },
                { value: 'half_day', label: 'Half Day' },
                { value: 'absent', label: 'Absent' },
                { value: 'on_leave', label: 'On Leave' },
                { value: 'holiday', label: 'Holiday' },
              ]}
            />
          </View>
        </View>

        <SMSSearchInput
          testID="daily-search-input"
          placeholder="Search staff name or code..."
          value={searchQuery}
          onChangeText={onSearchChange}
        />

        <View style={styles.controlsBottom}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Showing {rows.length} of {totalCount} staff
          </Text>
          {canCreate ? (
            <SMSButton
              testID="daily-manual-punch-btn"
              title="Manual Punch"
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} color="#FFFFFF" />}
              onPress={onOpenManualEntry}
            />
          ) : null}
        </View>
      </SMSCard>

      {isLoading && rows.length === 0 ? (
        <SMSLoading label="Loading daily attendance roster..." />
      ) : rows.length === 0 ? (
        <SMSEmptyState
          title="No staff attendance records found"
          description="No staff matched your filters for the selected date."
        />
      ) : (
        <View style={styles.list}>
          {rows.map((row) => {
            const statusMeta = getAttendanceStatusBadge(row.status);
            const workedFormatted = formatMinutesAsDuration(row.workedMinutes);
            const otFormatted =
              row.overtimeMinutes > 0
                ? formatMinutesAsDuration(row.overtimeMinutes)
                : '—';

            return (
              <SMSCard
                key={row.staffId}
                testID={`daily-attendance-row-${row.staffId}`}
                style={styles.rowCard}
              >
                <View style={styles.rowTop}>
                  <SMSAvatar
                    name={row.fullName}
                    uri={row.profilePhotoUrl}
                    size="sm"
                  />
                  <View style={styles.rowIdentity}>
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
                      {row.isCurrentlyIn ? (
                        <View
                          style={[
                            styles.liveDot,
                            { backgroundColor: theme.colors.success },
                          ]}
                        />
                      ) : null}
                      {row.isLocked ? (
                        <Lock size={12} color={theme.colors.warning} />
                      ) : null}
                    </View>
                    <Text
                      numberOfLines={1}
                      style={{ color: theme.colors.textMuted, fontSize: 11 }}
                    >
                      {row.employeeCode} • {row.designation}
                      {row.homeBranch?.name ? ` • ${row.homeBranch.name}` : ''}
                    </Text>
                  </View>
                  <SMSBadge
                    label={statusMeta.label}
                    variant={statusMeta.variant}
                    size="sm"
                  />
                </View>

                <View
                  style={[
                    styles.detailGrid,
                    {
                      backgroundColor: theme.colors.cardHover,
                      borderColor: theme.colors.borderSubtle,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <View style={styles.detailCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Shift
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: 11,
                        fontWeight: '600',
                      }}
                    >
                      {row.scheduledShift || '—'}
                    </Text>
                  </View>
                  <View style={styles.detailCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Check-In
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {formatTimeIso(row.checkInAt)}
                    </Text>
                    {row.checkInMethod ? (
                      <Text
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: 9,
                          textTransform: 'uppercase',
                        }}
                      >
                        {row.checkInMethod.replace('_', ' ')}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.detailCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Check-Out
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {formatTimeIso(row.checkOutAt)}
                    </Text>
                    {row.checkOutMethod ? (
                      <Text
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: 9,
                          textTransform: 'uppercase',
                        }}
                      >
                        {row.checkOutMethod.replace('_', ' ')}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.detailCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Worked / OT
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {workedFormatted}
                      {otFormatted !== '—' ? ` (+${otFormatted})` : ''}
                    </Text>
                  </View>
                </View>

                <View style={styles.rowActions}>
                  {row.hasPendingCorrection ? (
                    <SMSBadge
                      label="Correction Pending"
                      variant="warning"
                      size="sm"
                    />
                  ) : (
                    <View />
                  )}
                  {canUpdate && !row.isLocked ? (
                    <SMSButton
                      testID={`daily-correct-btn-${row.staffId}`}
                      title="Correct"
                      variant="outline"
                      size="sm"
                      leftIcon={<Edit3 size={13} color={theme.colors.primary} />}
                      onPress={() =>
                        onRequestCorrection({
                          attendanceId: row.attendanceId,
                          prefilledDate: selectedDate,
                          staffId: row.staffId,
                        })
                      }
                    />
                  ) : null}
                </View>
              </SMSCard>
            );
          })}

          {hasNextPage && onLoadMore ? (
            <SMSButton
              testID="daily-load-more-btn"
              title={isFetchingNextPage ? 'Loading more...' : 'Load More Staff'}
              variant="outline"
              loading={isFetchingNextPage}
              onPress={onLoadMore}
              fullWidth
            />
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  filterCard: { gap: 10 },
  filterRow: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  controlsBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  list: { gap: 10 },
  rowCard: { gap: 10 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowIdentity: { flex: 1, gap: 2 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  detailCell: { width: '46%', gap: 2 },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
