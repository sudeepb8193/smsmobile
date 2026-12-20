import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Calendar,
  Clock,
  Edit3,
  Lock,
  MapPin,
  Play,
  Square,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { getCurrentCheckInCoordinates } from '@/services/location';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import { staffAttendanceApi } from '../api/staffAttendance.api';
import type {
  AttendanceCorrectionRecord,
  AttendanceHistoryRecord,
  CorrectionModalTarget,
  MyAttendanceResponse,
} from '../types';
import {
  formatDisplayDate,
  formatMinutesAsDuration,
  formatTimeIso,
  getAttendanceStatusBadge,
} from '../utils';

export interface MyAttendanceTabProps {
  data?: MyAttendanceResponse | null;
  historyRows: AttendanceHistoryRecord[];
  myCorrections?: AttendanceCorrectionRecord[];
  isLoading?: boolean;
  isFetchingNextPage?: boolean;
  hasNextPage?: boolean;
  onLoadMore?: () => void;
  error?: unknown;
  onRefresh: () => void;
  onRequestCorrection: (target: CorrectionModalTarget) => void;
  branchId: string;
  organizationId: string | null;
}

function formatElapsed(checkInAt?: string | null): string {
  if (!checkInAt) return '00:00:00';
  const checkInMs = new Date(checkInAt).getTime();
  if (Number.isNaN(checkInMs)) return '00:00:00';
  const totalSec = Math.max(0, Math.floor((Date.now() - checkInMs) / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function MyAttendanceTab({
  data,
  historyRows,
  myCorrections = [],
  isLoading = false,
  isFetchingNextPage = false,
  hasNextPage = false,
  onLoadMore,
  error,
  onRefresh,
  onRequestCorrection,
  branchId,
  organizationId,
}: MyAttendanceTabProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();

  const staff = data?.staff;
  const todayData = data?.today;
  const todayRecord = todayData?.attendance ?? todayData?.attendanceRecord ?? null;
  const isCheckedIn = Boolean(
    todayData?.isCurrentlyIn ??
      (todayRecord?.checkInAt && !todayRecord?.checkOutAt),
  );

  const [isPunching, setIsPunching] = useState(false);
  const [tickNow, setTickNow] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!isCheckedIn || !todayRecord?.checkInAt) return;
    const interval = setInterval(() => {
      setTickNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [isCheckedIn, todayRecord?.checkInAt]);

  const elapsedTimer =
    isCheckedIn && todayRecord?.checkInAt
      ? (() => {
          const checkInMs = new Date(todayRecord.checkInAt).getTime();
          if (Number.isNaN(checkInMs)) return formatElapsed(todayRecord.checkInAt);
          const totalSec = Math.max(0, Math.floor((tickNow - checkInMs) / 1000));
          const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
          const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
          const s = String(totalSec % 60).padStart(2, '0');
          return `${h}:${m}:${s}`;
        })()
      : '00:00:00';

  const handlePunch = async () => {
    setIsPunching(true);
    try {
      let coords: { latitude: number; longitude: number } | null = null;
      try {
        const snapshot = await getCurrentCheckInCoordinates();
        if (snapshot) {
          coords = {
            latitude: snapshot.latitude,
            longitude: snapshot.longitude,
          };
        }
      } catch {
        coords = null;
      }

      const targetBranchId = staff?.homeBranchId || branchId;
      const payload = {
        branchId: targetBranchId,
        method: coords ? ('geofenced_app' as const) : ('manual' as const),
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      };

      if (isCheckedIn) {
        const res = await staffAttendanceApi.checkOutStaff(
          payload,
          organizationId,
        );
        showToast({
          variant: 'success',
          message: res?.message || 'Checked out successfully.',
        });
      } else {
        const res = await staffAttendanceApi.checkInStaff(
          payload,
          organizationId,
        );
        showToast({
          variant: 'success',
          message: res?.message || 'Checked in successfully.',
        });
      }
      onRefresh();
    } catch (err) {
      const message = isSmsApiError(err)
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Punch operation failed.';
      showToast({ variant: 'error', message });
    } finally {
      setIsPunching(false);
    }
  };

  if (isLoading && !data) {
    return <SMSLoading label="Loading your attendance dashboard..." />;
  }

  const isStaffNotLinked =
    !staff?.id ||
    (isSmsApiError(error) &&
      (error.code === 'STAFF_NOT_LINKED' || error.statusCode === 404));

  if (isStaffNotLinked) {
    return (
      <SMSCard>
        <SMSEmptyState
          testID="my-attendance-unlinked"
          title="No Linked Employee Profile"
          description="Your user account is not linked to an employee profile in the salon directory. Self-service check-in, check-out, and personal timesheets are only active for staff accounts."
        />
      </SMSCard>
    );
  }

  const todayStatusMeta = getAttendanceStatusBadge(
    todayRecord?.status ?? 'absent',
  );

  return (
    <View testID="my-attendance-tab" style={styles.container}>
      <SMSCard
        style={[
          styles.heroCard,
          isCheckedIn
            ? {
                backgroundColor: theme.colors.successSoft,
                borderColor: theme.colors.success,
              }
            : undefined,
        ]}
      >
        <View style={styles.heroHeader}>
          <View style={styles.heroTitleRow}>
            <Clock
              size={14}
              color={isCheckedIn ? theme.colors.success : theme.colors.primary}
            />
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: 11,
                fontWeight: '700',
                textTransform: 'uppercase',
              }}
            >
              Today&apos;s Punch Status
            </Text>
          </View>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
          </Text>
        </View>

        <View style={styles.timerRow}>
          <Text
            testID="my-attendance-timer"
            style={{
              color: theme.colors.textPrimary,
              fontSize: 34,
              fontWeight: '800',
              letterSpacing: -0.5,
            }}
          >
            {elapsedTimer}
          </Text>
          {isCheckedIn ? (
            <SMSBadge label="Clocked In" variant="success" showDot />
          ) : null}
        </View>

        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
          {isCheckedIn
            ? `Clocked in at ${formatTimeIso(todayRecord?.checkInAt)} (${todayRecord?.checkInMethod || 'mobile'}). Don't forget to clock out when leaving.`
            : todayRecord?.checkOutAt
              ? `Day completed. Clocked out at ${formatTimeIso(todayRecord.checkOutAt)}. Total worked: ${formatMinutesAsDuration(todayRecord.workedMinutes)}.`
              : 'You have not checked in yet today.'}
        </Text>

        <View
          style={[
            styles.heroFooter,
            { borderTopColor: theme.colors.borderSubtle },
          ]}
        >
          <View style={styles.gpsNotice}>
            <MapPin size={14} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              GPS-verified branch punch enabled
            </Text>
          </View>
          <SMSButton
            testID="my-attendance-punch-btn"
            title={
              isPunching
                ? 'Processing...'
                : isCheckedIn
                  ? 'Clock Out Now'
                  : 'Clock In Now'
            }
            variant={isCheckedIn ? 'danger' : 'primary'}
            size="lg"
            loading={isPunching}
            leftIcon={
              isCheckedIn ? (
                <Square size={16} color="#FFFFFF" />
              ) : (
                <Play size={16} color="#FFFFFF" />
              )
            }
            onPress={() => void handlePunch()}
            fullWidth
          />
        </View>
      </SMSCard>

      <SMSCard style={styles.shiftCard}>
        <View style={styles.heroTitleRow}>
          <Calendar size={14} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: 11,
              fontWeight: '700',
              textTransform: 'uppercase',
            }}
          >
            Planned Shift
          </Text>
        </View>

        {todayData?.scheduledShift ? (
          <View style={styles.shiftBody}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 20,
                fontWeight: '800',
              }}
            >
              {todayData.scheduledShift.startTime} —{' '}
              {todayData.scheduledShift.endTime}
            </Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              Break duration: {todayData.scheduledShift.breakDurationMinutes ?? 0}{' '}
              minutes
            </Text>
            <View style={styles.statusInline}>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                Today&apos;s Status:
              </Text>
              <SMSBadge
                label={todayStatusMeta.label}
                variant={todayStatusMeta.variant}
                size="sm"
              />
            </View>
          </View>
        ) : (
          <View style={styles.emptyShift}>
            {todayData?.isOnLeave ? (
              <SMSBadge label="On Approved Leave" variant="info" />
            ) : todayData?.isHoliday ? (
              <SMSBadge label="Branch Holiday" variant="neutral" />
            ) : (
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                No scheduled shift for today
              </Text>
            )}
          </View>
        )}

        <SMSButton
          testID="my-attendance-request-today-correction-btn"
          title="Request Today's Correction"
          variant="outline"
          size="sm"
          leftIcon={<Edit3 size={14} color={theme.colors.primary} />}
          onPress={() =>
            onRequestCorrection({
              attendanceId: todayRecord?.id,
              attendanceDate: todayData?.date,
              staffId: staff.id,
            })
          }
          fullWidth
        />
      </SMSCard>

      {myCorrections.length > 0 ? (
        <SMSCard style={styles.historyCard}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 14,
              fontWeight: '700',
            }}
          >
            My Recent Correction Requests ({myCorrections.length})
          </Text>
          {myCorrections.slice(0, 5).map((corr) => (
            <View
              key={corr.id}
              style={[
                styles.corrRow,
                {
                  backgroundColor: theme.colors.cardHover,
                  borderColor: theme.colors.borderSubtle,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <View style={styles.corrInfo}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {formatDisplayDate(corr.correctionDate)}
                </Text>
                <Text
                  numberOfLines={1}
                  style={{ color: theme.colors.textMuted, fontSize: 11 }}
                >
                  {corr.reason}
                </Text>
              </View>
              <SMSBadge
                label={corr.status.toUpperCase()}
                variant={
                  corr.status === 'approved'
                    ? 'success'
                    : corr.status === 'rejected'
                      ? 'danger'
                      : 'warning'
                }
                size="sm"
              />
            </View>
          ))}
        </SMSCard>
      ) : null}

      <SMSCard style={styles.historyCard}>
        <View style={styles.historyHeader}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 14,
              fontWeight: '700',
            }}
          >
            My Attendance History
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Past punches & payroll locks
          </Text>
        </View>

        {historyRows.length === 0 ? (
          <SMSEmptyState
            title="No past attendance records"
            description="Your recorded punches and shifts will appear here."
          />
        ) : (
          <View style={styles.historyList}>
            {historyRows.map((row) => {
              const meta = getAttendanceStatusBadge(row.status);
              return (
                <View
                  key={row.id}
                  testID={`my-history-row-${row.id}`}
                  style={[
                    styles.historyItem,
                    {
                      backgroundColor: theme.colors.cardHover,
                      borderColor: theme.colors.borderSubtle,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  <View style={styles.historyTop}>
                    <View style={styles.dateRow}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: 13,
                          fontWeight: '700',
                        }}
                      >
                        {formatDisplayDate(row.attendanceDate)}
                      </Text>
                      {row.isLocked ? (
                        <Lock size={12} color={theme.colors.warning} />
                      ) : null}
                    </View>
                    <SMSBadge
                      label={meta.label}
                      variant={meta.variant}
                      size="sm"
                    />
                  </View>

                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {row.branch?.name || 'Branch'} • In:{' '}
                    {formatTimeIso(row.checkInAt)} • Out:{' '}
                    {formatTimeIso(row.checkOutAt)}
                  </Text>

                  <View style={styles.historyBottom}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      Worked: {formatMinutesAsDuration(row.workedMinutes)}
                      {row.overtimeMinutes > 0
                        ? ` • OT: ${formatMinutesAsDuration(row.overtimeMinutes)}`
                        : ''}
                    </Text>

                    {!row.isLocked ? (
                      <SMSButton
                        testID={`my-history-correct-${row.id}`}
                        title="Correct"
                        variant="ghost"
                        size="sm"
                        leftIcon={<Edit3 size={13} color={theme.colors.primary} />}
                        onPress={() =>
                          onRequestCorrection({
                            attendanceId: row.id,
                            attendanceDate: row.attendanceDate,
                            staffId: staff.id,
                          })
                        }
                      />
                    ) : null}
                  </View>
                </View>
              );
            })}

            {hasNextPage && onLoadMore ? (
              <SMSButton
                testID="my-history-load-more-btn"
                title={isFetchingNextPage ? 'Loading more...' : 'Load More History'}
                variant="outline"
                loading={isFetchingNextPage}
                onPress={onLoadMore}
                fullWidth
              />
            ) : null}
          </View>
        )}
      </SMSCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  heroCard: { gap: 8 },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroFooter: { borderTopWidth: 1, paddingTop: 12, marginTop: 4, gap: 10 },
  gpsNotice: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  shiftCard: { gap: 10 },
  shiftBody: { gap: 4 },
  statusInline: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  emptyShift: { alignItems: 'center', paddingVertical: 12 },
  historyCard: { gap: 10 },
  historyHeader: { gap: 2 },
  historyList: { gap: 8 },
  historyItem: { borderWidth: 1, padding: 12, gap: 6 },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  historyBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  corrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  corrInfo: { flex: 1, gap: 2 },
});
