import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Sparkles, XCircle } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDatePicker, SMSDropdown, SMSTimePicker } from '@/components/forms';
import { SMSBadge, SMSButton, SMSModal } from '@/components/ui';
import type {
  AvailabilityPreferenceRecord,
  SaveWeeklySchedulePayload,
  SchedulingStaffRef,
  ShiftTemplateRecord,
  WeeklyScheduleVersion,
} from '../../types';
import {
  DAY_OPTIONS,
  fromTimeValue,
  parseYmd,
  toTimeValue,
  toYmd,
} from '../../utils';

interface DayFormState {
  dayOfWeek: number;
  dayName: string;
  isWorking: boolean;
  mode: 'template' | 'custom';
  shiftTemplateId: string;
  customStartTime: string;
  customEndTime: string;
  customBreakStartTime: string;
  customBreakEndTime: string;
}

export interface WeeklyScheduleModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: SaveWeeklySchedulePayload) => Promise<void>;
  staff: SchedulingStaffRef | null;
  templates?: ShiftTemplateRecord[];
  initialSchedule?: WeeklyScheduleVersion | null;
  preferences?: AvailabilityPreferenceRecord[];
  loading?: boolean;
}

export function WeeklyScheduleModal(props: WeeklyScheduleModalProps) {
  if (!props.visible || !props.staff) return null;
  return (
    <WeeklyScheduleModalBody
      key={`${props.staff.id}-${props.initialSchedule?.effectiveFrom ?? 'default'}`}
      {...props}
      staff={props.staff}
    />
  );
}

function WeeklyScheduleModalBody({
  visible,
  onClose,
  onSubmit,
  staff,
  templates = [],
  initialSchedule = null,
  preferences = [],
  loading = false,
}: Omit<WeeklyScheduleModalProps, 'staff'> & { staff: SchedulingStaffRef }) {
  const theme = useSmsTheme();

  const activeTemplates = templates.filter((t) => t.status === 'active');
  const fallbackTemplateId = activeTemplates[0]?.id ?? templates[0]?.id ?? '';

  const [effectiveFrom, setEffectiveFrom] = useState<Date>(
    () => parseYmd(initialSchedule?.effectiveFrom) ?? new Date(),
  );
  const [effectiveTo, setEffectiveTo] = useState<Date | null>(
    () => parseYmd(initialSchedule?.effectiveTo),
  );
  const [daysState, setDaysState] = useState<DayFormState[]>(() =>
    DAY_OPTIONS.map((d) => {
      const match = initialSchedule?.days?.find(
        (row) => row.dayOfWeek === d.index,
      );
      if (match) {
        const hasTemplate = Boolean(match.shiftTemplateId);
        return {
          dayOfWeek: d.index,
          dayName: d.name,
          isWorking: match.isWorking,
          mode: hasTemplate ? 'template' : 'custom',
          shiftTemplateId: match.shiftTemplateId ?? fallbackTemplateId,
          customStartTime: match.customStartTime ?? '09:00',
          customEndTime: match.customEndTime ?? '17:00',
          customBreakStartTime: match.customBreakStartTime ?? '13:00',
          customBreakEndTime: match.customBreakEndTime ?? '14:00',
        };
      }
      return {
        dayOfWeek: d.index,
        dayName: d.name,
        isWorking: d.index !== 0,
        mode: fallbackTemplateId ? 'template' : 'custom',
        shiftTemplateId: fallbackTemplateId,
        customStartTime: '09:00',
        customEndTime: '17:00',
        customBreakStartTime: '13:00',
        customBreakEndTime: '14:00',
      };
    }),
  );
  const [formError, setFormError] = useState<string | null>(null);

  const updateDay = (dayOfWeek: number, updates: Partial<DayFormState>) => {
    setDaysState((prev) =>
      prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, ...updates } : d)),
    );
  };

  const applyTemplateToAllWorkingDays = (templateId: string) => {
    setDaysState((prev) =>
      prev.map((d) =>
        d.isWorking ? { ...d, mode: 'template', shiftTemplateId: templateId } : d,
      ),
    );
  };

  const handleSubmit = async () => {
    setFormError(null);
    if (effectiveTo && toYmd(effectiveTo) < toYmd(effectiveFrom)) {
      setFormError('Effective to date cannot precede effective from date');
      return;
    }

    for (const d of daysState) {
      if (!d.isWorking) continue;
      if (d.mode === 'template') {
        if (!d.shiftTemplateId) {
          setFormError(`Please select a shift template for ${d.dayName}`);
          return;
        }
      } else {
        if (!d.customStartTime || !d.customEndTime) {
          setFormError(`Custom start and end time required for ${d.dayName}`);
          return;
        }
        if (d.customEndTime <= d.customStartTime) {
          setFormError(`End time must be after start time for ${d.dayName}`);
          return;
        }
      }
    }

    try {
      await onSubmit({
        staffId: staff.id,
        effectiveFrom: toYmd(effectiveFrom),
        effectiveTo: effectiveTo ? toYmd(effectiveTo) : null,
        days: daysState.map((d) => ({
          dayOfWeek: d.dayOfWeek,
          isWorking: d.isWorking,
          shiftTemplateId:
            d.isWorking && d.mode === 'template' ? d.shiftTemplateId : null,
          customStartTime:
            d.isWorking && d.mode === 'custom' ? d.customStartTime : null,
          customEndTime:
            d.isWorking && d.mode === 'custom' ? d.customEndTime : null,
          customBreakStartTime:
            d.isWorking && d.mode === 'custom'
              ? d.customBreakStartTime || null
              : null,
          customBreakEndTime:
            d.isWorking && d.mode === 'custom'
              ? d.customBreakEndTime || null
              : null,
        })),
      });
    } catch {
      // handled by caller toast
    }
  };

  const templateOptions = activeTemplates.map((t) => ({
    value: t.id,
    label: `${t.name} (${t.startTime}-${t.endTime})`,
  }));

  return (
    <SMSModal
      testID="weekly-schedule-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={`Weekly Schedule — ${staff.fullName}`}
      subtitle={staff.employeeCode ?? undefined}
      footer={
        <View style={styles.footer}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={onClose}
            disabled={loading}
            style={styles.btn}
          />
          <SMSButton
            testID="weekly-schedule-submit-btn"
            title="Save Schedule"
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        {formError ? (
          <View
            style={[
              styles.errBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
              {formError}
            </Text>
          </View>
        ) : null}

        <View style={styles.row}>
          <View style={styles.half}>
            <SMSDatePicker
              label="Effective From"
              required
              value={effectiveFrom}
              onChange={setEffectiveFrom}
            />
          </View>
          <View style={styles.half}>
            <SMSDatePicker
              label="Effective To (Optional)"
              placeholder="Ongoing"
              value={effectiveTo}
              minDate={effectiveFrom}
              onChange={setEffectiveTo}
            />
          </View>
        </View>

        {templateOptions.length > 0 ? (
          <View
            style={[
              styles.quickBox,
              {
                backgroundColor: theme.colors.primarySoft,
                borderColor: theme.colors.primaryBorder,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View style={styles.quickTitle}>
              <Sparkles size={13} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.primary,
                  fontSize: 11,
                  fontWeight: '700',
                }}
              >
                Quick Apply Template to All Working Days
              </Text>
            </View>
            <View style={styles.quickChips}>
              {activeTemplates.slice(0, 3).map((t) => (
                <SMSButton
                  key={t.id}
                  testID={`quick-apply-template-${t.id}`}
                  title={t.name}
                  variant="primary"
                  size="sm"
                  onPress={() => applyTemplateToAllWorkingDays(t.id)}
                />
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.daysList}>
          {daysState.map((day) => {
            const dayPref = preferences.find(
              (p) => p.staffId === staff.id && p.dayOfWeek === day.dayOfWeek,
            );
            return (
              <View
                key={day.dayOfWeek}
                style={[
                  styles.dayCard,
                  {
                    borderRadius: theme.radius.lg,
                    borderColor: day.isWorking
                      ? theme.colors.border
                      : theme.colors.borderSubtle,
                    backgroundColor: day.isWorking
                      ? theme.colors.card
                      : theme.colors.cardHover,
                  },
                ]}
              >
                <View style={styles.dayTop}>
                  <View style={styles.dayTitleRow}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 13,
                        fontWeight: '700',
                      }}
                    >
                      {day.dayName}
                    </Text>
                    {dayPref ? (
                      <SMSBadge
                        label={`Pref: ${dayPref.preferenceType}`}
                        variant={
                          dayPref.preferenceType === 'unavailable'
                            ? 'danger'
                            : dayPref.preferenceType === 'avoid'
                              ? 'warning'
                              : 'success'
                        }
                        size="sm"
                      />
                    ) : null}
                  </View>

                  <Pressable
                    testID={`weekly-toggle-day-${day.dayOfWeek}`}
                    onPress={() =>
                      updateDay(day.dayOfWeek, { isWorking: !day.isWorking })
                    }
                    style={[
                      styles.workBtn,
                      {
                        borderRadius: theme.radius.pill,
                        backgroundColor: day.isWorking
                          ? theme.colors.successSoft
                          : theme.colors.cardHover,
                        borderColor: day.isWorking
                          ? theme.colors.success
                          : theme.colors.border,
                      },
                    ]}
                  >
                    {day.isWorking ? (
                      <CheckCircle2 size={13} color={theme.colors.success} />
                    ) : (
                      <XCircle size={13} color={theme.colors.textMuted} />
                    )}
                    <Text
                      style={{
                        color: day.isWorking
                          ? theme.colors.success
                          : theme.colors.textMuted,
                        fontSize: 11,
                        fontWeight: '700',
                      }}
                    >
                      {day.isWorking ? 'Working' : 'Day Off'}
                    </Text>
                  </Pressable>
                </View>

                {day.isWorking ? (
                  <View style={styles.dayConfig}>
                    <View style={styles.modeRow}>
                      <Pressable
                        onPress={() =>
                          updateDay(day.dayOfWeek, { mode: 'template' })
                        }
                        style={[
                          styles.modePill,
                          {
                            borderRadius: theme.radius.md,
                            backgroundColor:
                              day.mode === 'template'
                                ? theme.colors.primary
                                : theme.colors.cardHover,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color:
                              day.mode === 'template'
                                ? theme.colors.onPrimary
                                : theme.colors.textSecondary,
                            fontSize: 11,
                            fontWeight: '700',
                          }}
                        >
                          Template
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          updateDay(day.dayOfWeek, { mode: 'custom' })
                        }
                        style={[
                          styles.modePill,
                          {
                            borderRadius: theme.radius.md,
                            backgroundColor:
                              day.mode === 'custom'
                                ? theme.colors.primary
                                : theme.colors.cardHover,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color:
                              day.mode === 'custom'
                                ? theme.colors.onPrimary
                                : theme.colors.textSecondary,
                            fontSize: 11,
                            fontWeight: '700',
                          }}
                        >
                          Custom Hours
                        </Text>
                      </Pressable>
                    </View>

                    {day.mode === 'template' ? (
                      <SMSDropdown
                        placeholder="Select shift template..."
                        options={templateOptions}
                        value={day.shiftTemplateId}
                        onChange={(val) =>
                          updateDay(day.dayOfWeek, { shiftTemplateId: val })
                        }
                      />
                    ) : (
                      <View style={styles.row}>
                        <View style={styles.half}>
                          <SMSTimePicker
                            label="Start"
                            startHour={0}
                            endHour={23}
                            value={toTimeValue(day.customStartTime)}
                            onChange={(v) =>
                              updateDay(day.dayOfWeek, {
                                customStartTime: fromTimeValue(v),
                              })
                            }
                          />
                        </View>
                        <View style={styles.half}>
                          <SMSTimePicker
                            label="End"
                            startHour={0}
                            endHour={23}
                            value={toTimeValue(day.customEndTime)}
                            onChange={(v) =>
                              updateDay(day.dayOfWeek, {
                                customEndTime: fromTimeValue(v),
                              })
                            }
                          />
                        </View>
                      </View>
                    )}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
  errBox: { borderWidth: 1, padding: 10 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  quickBox: { borderWidth: 1, padding: 10, gap: 8 },
  quickTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  quickChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  daysList: { gap: 10 },
  dayCard: { borderWidth: 1, padding: 12, gap: 10 },
  dayTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dayTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  workBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
  },
  dayConfig: { gap: 8 },
  modeRow: { flexDirection: 'row', gap: 6 },
  modePill: { flex: 1, alignItems: 'center', paddingVertical: 6 },
});
