import { useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  Plus,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import { SMSAvatar, SMSButton, SMSCard } from '@/components/ui';
import { staffSchedulingApi } from '../api/staffScheduling.api';
import { CopyScheduleModal } from './modals/CopyScheduleModal';
import { ScheduleOverrideModal } from './modals/ScheduleOverrideModal';
import { WeeklyScheduleModal } from './modals/WeeklyScheduleModal';
import type {
  AvailabilityPreferenceRecord,
  CopyWeeklySchedulePayload,
  CreateScheduleOverridePayload,
  SaveWeeklySchedulePayload,
  SchedulingStaffRef,
  ShiftTemplateRecord,
  TeamScheduleResponse,
  WeeklyScheduleVersion,
} from '../types';
import {
  formatTime12Short,
  formatWeekDisplay,
  getInitialMonday,
  shiftYmd,
} from '../utils';

const DAY_SHORT_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export interface WeeklyScheduleBuilderTabProps {
  teamSchedule: TeamScheduleResponse | null;
  templates: ShiftTemplateRecord[];
  preferences?: AvailabilityPreferenceRecord[];
  staffList?: SchedulingStaffRef[];
  organizationId: string | null;
  branchId?: string;
  selectedWeekStartDate: string;
  onChangeWeekStartDate: (next: string) => void;
  loading?: boolean;
  onSaveSchedule: (payload: SaveWeeklySchedulePayload) => Promise<void>;
  onCopySchedule: (payload: CopyWeeklySchedulePayload) => Promise<void>;
  onCreateOverride: (payload: CreateScheduleOverridePayload) => Promise<void>;
}

export function WeeklyScheduleBuilderTab({
  teamSchedule,
  templates,
  preferences = [],
  staffList: propStaffList = [],
  organizationId,
  branchId,
  selectedWeekStartDate,
  onChangeWeekStartDate,
  loading = false,
  onSaveSchedule,
  onCopySchedule,
  onCreateOverride,
}: WeeklyScheduleBuilderTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(branchId ?? null);

  const canCreate = can('staff_schedule.create');

  const [scheduleModalStaff, setScheduleModalStaff] =
    useState<SchedulingStaffRef | null>(null);
  const [initialStaffSchedule, setInitialStaffSchedule] =
    useState<WeeklyScheduleVersion | null>(null);
  const [loadingStaffScheduleId, setLoadingStaffScheduleId] = useState<
    string | null
  >(null);
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [overrideTarget, setOverrideTarget] = useState<{
    staffId: string;
    date?: string;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const staffList = (() => {
    const seen = new Set<string>();
    const combined: SchedulingStaffRef[] = [];
    for (const row of teamSchedule?.teamGrid ?? []) {
      if (!seen.has(row.staff.id)) {
        seen.add(row.staff.id);
        combined.push(row.staff);
      }
    }
    for (const s of propStaffList) {
      if (!seen.has(s.id)) {
        seen.add(s.id);
        combined.push(s);
      }
    }
    return combined;
  })();

  const handleOpenStaffSchedule = async (staff: SchedulingStaffRef) => {
    if (!canCreate) return;
    setLoadingStaffScheduleId(staff.id);
    try {
      const versions = await staffSchedulingApi.fetchStaffWeeklySchedule(
        staff.id,
        selectedWeekStartDate,
        organizationId,
      );
      setInitialStaffSchedule(versions[0] ?? null);
    } catch {
      setInitialStaffSchedule(null);
    } finally {
      setLoadingStaffScheduleId(null);
      setScheduleModalStaff(staff);
    }
  };

  const handleExport = async () => {
    const grid = teamSchedule?.teamGrid ?? [];
    const lines = grid.map((row) => {
      const workingDays = row.days
        .map((d) => {
          const dayName = DAY_SHORT_NAMES[d.dayOfWeek] ?? '';
          if (!d.isWorking) return `${dayName}: Off`;
          const range =
            d.startTime && d.endTime
              ? `${formatTime12Short(d.startTime)}-${formatTime12Short(d.endTime)}`
              : d.templateName ?? 'Working';
          return `${dayName}: ${range}`;
        })
        .join(', ');
      return `${row.staff.fullName} — ${workingDays}`;
    });
    await Share.share({
      title: `Team Schedule (${formatWeekDisplay(selectedWeekStartDate)})`,
      message: `Team Schedule (${formatWeekDisplay(selectedWeekStartDate)})\n\n${lines.join('\n')}`,
    });
  };

  return (
    <View testID="weekly-schedule-tab" style={styles.container}>
      {/* Week Control Bar */}
      <SMSCard style={styles.controlCard}>
        <View style={styles.weekBar}>
          <Pressable
            testID="weekly-prev-btn"
            accessibilityLabel="Previous week"
            onPress={() =>
              onChangeWeekStartDate(shiftYmd(selectedWeekStartDate, -7))
            }
            style={[
              styles.navArrow,
              {
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.cardHover,
              },
            ]}
          >
            <ChevronLeft size={16} color={theme.colors.textPrimary} />
          </Pressable>

          <Pressable
            testID="weekly-current-btn"
            onPress={() => onChangeWeekStartDate(getInitialMonday())}
            style={styles.weekLabelWrap}
          >
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 13,
                fontWeight: '700',
              }}
            >
              {formatWeekDisplay(selectedWeekStartDate)}
            </Text>
            <Text style={{ color: theme.colors.primary, fontSize: 10 }}>
              Tap for current week
            </Text>
          </Pressable>

          <Pressable
            testID="weekly-next-btn"
            accessibilityLabel="Next week"
            onPress={() =>
              onChangeWeekStartDate(shiftYmd(selectedWeekStartDate, 7))
            }
            style={[
              styles.navArrow,
              {
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.cardHover,
              },
            ]}
          >
            <ChevronRight size={16} color={theme.colors.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.barActions}>
          {canCreate ? (
            <SMSButton
              testID="weekly-copy-schedule-btn"
              title="Copy Schedule"
              variant="secondary"
              size="sm"
              disabled={staffList.length === 0}
              leftIcon={<Copy size={13} color={theme.colors.primary} />}
              onPress={() => setCopyModalOpen(true)}
            />
          ) : null}
          <SMSButton
            testID="weekly-export-btn"
            title="Export"
            variant="outline"
            size="sm"
            disabled={staffList.length === 0}
            leftIcon={<Download size={13} color={theme.colors.primary} />}
            onPress={() => void handleExport()}
          />
        </View>
      </SMSCard>

      {/* Legend */}
      <View style={styles.legendRow}>
        {[
          { label: 'Working', color: theme.colors.info },
          { label: 'Off', color: theme.colors.textMuted },
          { label: 'Evening', color: theme.colors.primary },
          { label: 'Training', color: theme.colors.warning },
          { label: 'Override', color: theme.colors.success },
        ].map((item) => (
          <View key={item.label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>

      {/* Team Grid Cards */}
      {loading && (!teamSchedule?.teamGrid || teamSchedule.teamGrid.length === 0) ? (
        <SMSLoading label="Loading weekly team schedule..." />
      ) : !teamSchedule?.teamGrid || teamSchedule.teamGrid.length === 0 ? (
        <SMSEmptyState
          icon={<Users size={28} color={theme.colors.primary} />}
          title="No Staff Assigned to this Branch"
          description="Assign staff members to this branch in Staff Management, then configure their recurring weekly working schedules."
        />
      ) : (
        <View style={styles.rosterList}>
          {teamSchedule.teamGrid.map((row) => (
            <SMSCard
              key={row.staff.id}
              testID={`team-schedule-row-${row.staff.id}`}
              style={styles.staffCard}
            >
              <View style={styles.staffHeader}>
                <SMSAvatar
                  name={row.staff.fullName}
                  uri={row.staff.profilePhotoUrl ?? row.staff.avatarUrl}
                  size="sm"
                />
                <View style={styles.staffMeta}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 14,
                      fontWeight: '700',
                    }}
                  >
                    {row.staff.fullName}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {row.staff.primaryDesignation ?? 'Stylist'}
                  </Text>
                </View>

                {canCreate ? (
                  <View style={styles.rowBtns}>
                    <SMSButton
                      testID={`edit-staff-schedule-${row.staff.id}`}
                      title="Edit Week"
                      variant="outline"
                      size="sm"
                      loading={loadingStaffScheduleId === row.staff.id}
                      leftIcon={<Edit3 size={12} color={theme.colors.primary} />}
                      onPress={() => void handleOpenStaffSchedule(row.staff)}
                    />
                    <SMSButton
                      testID={`override-staff-${row.staff.id}`}
                      title="Override"
                      variant="ghost"
                      size="sm"
                      leftIcon={<Plus size={12} color={theme.colors.primary} />}
                      onPress={() =>
                        setOverrideTarget({ staffId: row.staff.id })
                      }
                    />
                  </View>
                ) : null}
              </View>

              <View style={styles.daysGrid}>
                {row.days.map((day) => {
                  const dayName = DAY_SHORT_NAMES[day.dayOfWeek] ?? '';
                  const isEvening =
                    day.startTime && Number(day.startTime.split(':')[0]) >= 12;
                  const isOverride = Boolean(day.override);
                  const isTraining =
                    day.blocksCount > 0 ||
                    Boolean(
                      day.templateName &&
                        day.templateName.toLowerCase().includes('training'),
                    );

                  let pillBg = theme.colors.infoSoft;
                  let pillText = theme.colors.info;
                  if (isOverride) {
                    pillBg = theme.colors.successSoft;
                    pillText = theme.colors.success;
                  } else if (isTraining) {
                    pillBg = theme.colors.warningSoft;
                    pillText = theme.colors.warning;
                  } else if (isEvening) {
                    pillBg = theme.colors.primarySoft;
                    pillText = theme.colors.primary;
                  }

                  const range =
                    day.startTime && day.endTime
                      ? `${formatTime12Short(day.startTime)} – ${formatTime12Short(day.endTime)}`
                      : day.templateName ?? 'Working';

                  return (
                    <Pressable
                      key={day.date}
                      onPress={() => {
                        if (canCreate) {
                          setOverrideTarget({
                            staffId: row.staff.id,
                            date: day.date,
                          });
                        }
                      }}
                      style={[
                        styles.dayCell,
                        {
                          borderRadius: theme.radius.md,
                          backgroundColor: day.isWorking
                            ? pillBg
                            : theme.colors.cardHover,
                          borderColor: day.isWorking
                            ? pillText
                            : theme.colors.borderSubtle,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: theme.colors.textSecondary,
                          fontSize: 10,
                          fontWeight: '700',
                        }}
                      >
                        {dayName} ({day.date.slice(5)})
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: day.isWorking ? pillText : theme.colors.textMuted,
                          fontSize: 11,
                          fontWeight: '700',
                        }}
                      >
                        {day.isWorking
                          ? isTraining
                            ? `Training (${range})`
                            : range
                          : 'Off'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </SMSCard>
          ))}
        </View>
      )}

      <WeeklyScheduleModal
        visible={Boolean(scheduleModalStaff)}
        onClose={() => {
          setScheduleModalStaff(null);
          setInitialStaffSchedule(null);
        }}
        staff={scheduleModalStaff}
        templates={templates}
        initialSchedule={initialStaffSchedule}
        preferences={preferences}
        loading={actionLoading}
        onSubmit={async (payload) => {
          setActionLoading(true);
          try {
            await onSaveSchedule(payload);
            setScheduleModalStaff(null);
            setInitialStaffSchedule(null);
          } finally {
            setActionLoading(false);
          }
        }}
      />

      <CopyScheduleModal
        visible={copyModalOpen}
        onClose={() => setCopyModalOpen(false)}
        staffList={staffList}
        loading={actionLoading}
        onSubmit={async (payload) => {
          setActionLoading(true);
          try {
            await onCopySchedule(payload);
            setCopyModalOpen(false);
          } finally {
            setActionLoading(false);
          }
        }}
      />

      <ScheduleOverrideModal
        visible={Boolean(overrideTarget)}
        onClose={() => setOverrideTarget(null)}
        staffList={staffList}
        initialStaffId={overrideTarget?.staffId}
        initialDate={overrideTarget?.date}
        loading={actionLoading}
        onSubmit={async (payload) => {
          setActionLoading(true);
          try {
            await onCreateOverride(payload);
            setOverrideTarget(null);
          } finally {
            setActionLoading(false);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  controlCard: { gap: 10 },
  weekBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  navArrow: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekLabelWrap: { flex: 1, alignItems: 'center' },
  barActions: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  rosterList: { gap: 10 },
  staffCard: { gap: 10 },
  staffHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  staffMeta: { flex: 1, gap: 2 },
  rowBtns: { flexDirection: 'row', gap: 6 },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dayCell: {
    width: '48%',
    flexGrow: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    gap: 2,
  },
});
