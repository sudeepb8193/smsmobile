import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Copy, Moon, Utensils } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSTimePicker, type SMSTimeValue } from '@/components/forms';
import { SMSBadge, SMSButton, SMSCard, SMSSwitch } from '@/components/ui';
import type { OrganisationSetupBusinessHour } from '../types';
import { WEEKDAYS_ORDERED } from '../utils/constants';

export interface BusinessHoursEditorProps {
  hours: OrganisationSetupBusinessHour[];
  onChangeDay: (
    dayOfWeek: number,
    patch: Partial<OrganisationSetupBusinessHour>,
  ) => void;
  onCopyMondayToAll: () => void;
  dayErrors?: Record<number, string | undefined>;
  disabled?: boolean;
}

function toTimeValue(raw?: string | null): SMSTimeValue | null {
  if (!raw || !/^\d{2}:\d{2}$/.test(raw)) return null;
  const parts = raw.split(':').map(Number);
  const hours = parts[0];
  const minutes = parts[1];
  if (hours === undefined || minutes === undefined || Number.isNaN(hours) || Number.isNaN(minutes)) {
    return null;
  }
  return { hours, minutes };
}

function toTimeString(val: SMSTimeValue): string {
  return `${String(val.hours).padStart(2, '0')}:${String(val.minutes).padStart(2, '0')}`;
}

export function BusinessHoursEditor({
  hours,
  onChangeDay,
  onCopyMondayToAll,
  dayErrors = {},
  disabled = false,
}: BusinessHoursEditorProps) {
  const theme = useSmsTheme();

  const hoursMap = useMemo(() => {
    const map = new Map<number, OrganisationSetupBusinessHour>();
    hours.forEach((h) => map.set(h.dayOfWeek, h));
    return map;
  }, [hours]);

  const openDaysCount = hours.filter((h) => h.isOpen).length;

  return (
    <View style={styles.wrapper}>
      <SMSCard variant="outlined">
        <View style={styles.overviewHeader}>
          <View>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              Weekly Schedule Preview
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                marginTop: 2,
              }}
            >
              {openDaysCount} of 7 days open • Branch overrides can be configured later
            </Text>
          </View>
          <SMSBadge label={`${openDaysCount}d Open`} variant="primary" size="sm" />
        </View>

        <View style={styles.weekStrip}>
          {WEEKDAYS_ORDERED.map((d) => {
            const day = hoursMap.get(d.dayOfWeek);
            const isOpen = Boolean(day?.isOpen);
            return (
              <View
                key={d.dayOfWeek}
                style={[
                  styles.dayPill,
                  {
                    backgroundColor: isOpen ? theme.colors.primarySoft : theme.colors.cardHover,
                    borderColor: isOpen ? theme.colors.primary : theme.colors.borderSubtle,
                    borderRadius: theme.radius.sm,
                  },
                ]}
              >
                <Text
                  style={{
                    color: isOpen ? theme.colors.primary : theme.colors.textMuted,
                    fontSize: 11,
                    fontWeight: '700',
                  }}
                >
                  {d.short}
                </Text>
                <Text
                  style={{
                    color: isOpen ? theme.colors.textSecondary : theme.colors.textMuted,
                    fontSize: 9,
                    marginTop: 2,
                  }}
                >
                  {isOpen ? day?.openTime || 'Open' : 'Off'}
                </Text>
              </View>
            );
          })}
        </View>

        <SMSButton
          testID="copy-monday-hours-button"
          title="Copy Monday Schedule to All Days"
          variant="outline"
          size="sm"
          leftIcon={<Copy size={14} color={theme.colors.primary} />}
          onPress={onCopyMondayToAll}
          disabled={disabled}
          fullWidth
        />
      </SMSCard>

      <View style={styles.daysList}>
        {WEEKDAYS_ORDERED.map((weekday) => {
          const item = hoursMap.get(weekday.dayOfWeek) ?? {
            dayOfWeek: weekday.dayOfWeek,
            isOpen: weekday.dayOfWeek !== 0,
            openTime: '09:00',
            closeTime: '20:00',
            breakStartTime: '',
            breakEndTime: '',
            spansMidnight: false,
          };
          const dayError = dayErrors[weekday.dayOfWeek];
          const hasBreak = Boolean(item.breakStartTime || item.breakEndTime);

          return (
            <SMSCard
              key={weekday.dayOfWeek}
              variant={item.isOpen ? 'elevated' : 'filled'}
              style={dayError ? { borderColor: theme.colors.danger } : undefined}
            >
              <View style={styles.dayHeader}>
                <View style={styles.dayTitleGroup}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.base,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {weekday.label}
                  </Text>
                  <SMSBadge
                    label={item.isOpen ? 'Open' : 'Closed'}
                    variant={item.isOpen ? 'success' : 'neutral'}
                    size="sm"
                  />
                </View>

                <SMSSwitch
                  testID={`day-open-switch-${weekday.dayOfWeek}`}
                  value={item.isOpen}
                  disabled={disabled}
                  onValueChange={(nextOpen) =>
                    onChangeDay(weekday.dayOfWeek, {
                      isOpen: nextOpen,
                      openTime: nextOpen ? item.openTime || '09:00' : '',
                      closeTime: nextOpen ? item.closeTime || '20:00' : '',
                      breakStartTime: nextOpen ? item.breakStartTime : '',
                      breakEndTime: nextOpen ? item.breakEndTime : '',
                      spansMidnight: nextOpen ? item.spansMidnight : false,
                    })
                  }
                />
              </View>

              {item.isOpen ? (
                <View style={styles.timeControls}>
                  <View style={styles.timeRow}>
                    <View style={styles.timeCol}>
                      <SMSTimePicker
                        testID={`day-open-time-${weekday.dayOfWeek}`}
                        label="Opens"
                        value={toTimeValue(item.openTime)}
                        startHour={0}
                        endHour={23}
                        minuteStep={15}
                        disabled={disabled}
                        onChange={(t) =>
                          onChangeDay(weekday.dayOfWeek, { openTime: toTimeString(t) })
                        }
                      />
                    </View>
                    <View style={styles.timeCol}>
                      <SMSTimePicker
                        testID={`day-close-time-${weekday.dayOfWeek}`}
                        label="Closes"
                        value={toTimeValue(item.closeTime)}
                        startHour={0}
                        endHour={23}
                        minuteStep={15}
                        disabled={disabled}
                        onChange={(t) =>
                          onChangeDay(weekday.dayOfWeek, { closeTime: toTimeString(t) })
                        }
                      />
                    </View>
                  </View>

                  <View style={styles.subToggles}>
                    <SMSSwitch
                      testID={`day-overnight-switch-${weekday.dayOfWeek}`}
                      label="Spans midnight"
                      description="Enable when closing time passes 00:00 next day"
                      value={item.spansMidnight}
                      disabled={disabled}
                      onValueChange={(spansMidnight) =>
                        onChangeDay(weekday.dayOfWeek, { spansMidnight })
                      }
                    />
                    <View style={styles.subIconNote}>
                      <Moon size={13} color={theme.colors.textMuted} />
                      <Utensils size={13} color={theme.colors.textMuted} />
                    </View>
                    <SMSSwitch
                      testID={`day-break-switch-${weekday.dayOfWeek}`}
                      label="Mid-day break"
                      description="Exclude lunch or cleaning break from booking slots"
                      value={hasBreak}
                      disabled={disabled}
                      onValueChange={(enabledBreak) =>
                        onChangeDay(weekday.dayOfWeek, {
                          breakStartTime: enabledBreak ? item.breakStartTime || '13:00' : '',
                          breakEndTime: enabledBreak ? item.breakEndTime || '14:00' : '',
                        })
                      }
                    />
                  </View>

                  {hasBreak ? (
                    <View style={styles.timeRow}>
                      <View style={styles.timeCol}>
                        <SMSTimePicker
                          testID={`day-break-start-${weekday.dayOfWeek}`}
                          label="Break Start"
                          value={toTimeValue(item.breakStartTime)}
                          startHour={0}
                          endHour={23}
                          minuteStep={15}
                          disabled={disabled}
                          onChange={(t) =>
                            onChangeDay(weekday.dayOfWeek, { breakStartTime: toTimeString(t) })
                          }
                        />
                      </View>
                      <View style={styles.timeCol}>
                        <SMSTimePicker
                          testID={`day-break-end-${weekday.dayOfWeek}`}
                          label="Break End"
                          value={toTimeValue(item.breakEndTime)}
                          startHour={0}
                          endHour={23}
                          minuteStep={15}
                          disabled={disabled}
                          onChange={(t) =>
                            onChangeDay(weekday.dayOfWeek, { breakEndTime: toTimeString(t) })
                          }
                        />
                      </View>
                    </View>
                  ) : null}

                  {dayError ? (
                    <Text
                      accessibilityRole="alert"
                      style={{
                        color: theme.colors.danger,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.medium,
                      }}
                    >
                      {dayError}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </SMSCard>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 14,
  },
  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  weekStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
    marginBottom: 12,
  },
  dayPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 2,
    borderWidth: 1,
  },
  daysList: {
    gap: 10,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dayTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeControls: {
    marginTop: 12,
    gap: 10,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  timeCol: {
    flex: 1,
  },
  subToggles: {
    gap: 8,
    paddingTop: 4,
  },
  subIconNote: {
    display: 'none',
  },
});
