import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CalendarOff,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSLoading } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import type { BlackoutPeriodRecord, LeaveCalendarEvent } from '../types';
import { formatShortDate, toYmd } from '../utils';

export interface LeaveCalendarTabProps {
  calendarEvents: LeaveCalendarEvent[];
  blackoutPeriods: BlackoutPeriodRecord[];
  isLoading?: boolean;
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function LeaveCalendarTab({
  calendarEvents,
  blackoutPeriods,
  isLoading = false,
}: LeaveCalendarTabProps) {
  const theme = useSmsTheme();

  const [activeDate, setActiveDate] = useState<Date>(() => new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() =>
    toYmd(new Date()),
  );

  const calendarDays = useMemo(() => {
    const year = activeDate.getFullYear();
    const month = activeDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const days: {
      dayNumber: number | null;
      dateStr: string | null;
      isCurrentMonth: boolean;
    }[] = [];
    for (let i = 0; i < firstDayIndex; i += 1) {
      days.push({ dayNumber: null, dateStr: null, isCurrentMonth: false });
    }
    for (let d = 1; d <= totalDays; d += 1) {
      const mStr = String(month + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      days.push({
        dayNumber: d,
        dateStr: `${year}-${mStr}-${dStr}`,
        isCurrentMonth: true,
      });
    }
    return days;
  }, [activeDate]);

  const monthYearLabel = activeDate.toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const eventsByDate = useMemo(() => {
    const map: Record<string, LeaveCalendarEvent[]> = {};
    for (const evt of calendarEvents) {
      const startStr = (evt.startDate ?? evt.date)?.slice(0, 10);
      const endStr = (evt.endDate ?? evt.startDate ?? evt.date)?.slice(0, 10);
      if (startStr && endStr) {
        const cur = new Date(startStr);
        const end = new Date(endStr);
        let guard = 0;
        while (cur <= end && guard < 60) {
          const key = cur.toISOString().slice(0, 10);
          if (!map[key]) map[key] = [];
          map[key]!.push(evt);
          cur.setDate(cur.getDate() + 1);
          guard += 1;
        }
      } else if (startStr) {
        if (!map[startStr]) map[startStr] = [];
        map[startStr]!.push(evt);
      }
    }
    return map;
  }, [calendarEvents]);

  const activeBlackouts = useMemo(
    () => blackoutPeriods.filter((b) => b.isActive ?? true),
    [blackoutPeriods],
  );

  const selectedDayEvents = eventsByDate[selectedDateStr] ?? [];
  const selectedDayBlackouts = activeBlackouts.filter(
    (b) =>
      b.startDate.slice(0, 10) <= selectedDateStr &&
      b.endDate.slice(0, 10) >= selectedDateStr,
  );

  const todayStr = toYmd(new Date());

  return (
    <View testID="leave-calendar-tab" style={styles.container}>
      <SMSCard style={styles.navCard}>
        <View style={styles.navRow}>
          <Pressable
            testID="calendar-prev-month-btn"
            onPress={() =>
              setActiveDate(
                (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
              )
            }
            style={[
              styles.arrowBtn,
              {
                borderColor: theme.colors.borderSubtle,
                backgroundColor: theme.colors.cardHover,
              },
            ]}
          >
            <ChevronLeft size={18} color={theme.colors.textPrimary} />
          </Pressable>

          <Text
            testID="calendar-month-label"
            style={{
              color: theme.colors.textPrimary,
              fontSize: 16,
              fontWeight: '800',
              flex: 1,
              textAlign: 'center',
            }}
          >
            {monthYearLabel}
          </Text>

          <SMSButton
            testID="calendar-today-btn"
            title="Today"
            variant="outline"
            size="sm"
            onPress={() => {
              const now = new Date();
              setActiveDate(now);
              setSelectedDateStr(toYmd(now));
            }}
          />

          <Pressable
            testID="calendar-next-month-btn"
            onPress={() =>
              setActiveDate(
                (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
              )
            }
            style={[
              styles.arrowBtn,
              {
                borderColor: theme.colors.borderSubtle,
                backgroundColor: theme.colors.cardHover,
              },
            ]}
          >
            <ChevronRight size={18} color={theme.colors.textPrimary} />
          </Pressable>
        </View>
      </SMSCard>

      {activeBlackouts.length > 0 ? (
        <View
          style={[
            styles.blackoutBanner,
            {
              backgroundColor: theme.colors.dangerSoft,
              borderColor: theme.colors.danger,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <CalendarOff size={16} color={theme.colors.danger} />
          <View style={styles.blackoutText}>
            <Text
              style={{
                color: theme.colors.danger,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Active Blackout Notice
            </Text>
            {activeBlackouts.map((b) => (
              <Text
                key={b.id}
                style={{ color: theme.colors.textPrimary, fontSize: 11 }}
              >
                {b.name} ({formatShortDate(b.startDate)} —{' '}
                {formatShortDate(b.endDate)})
              </Text>
            ))}
          </View>
        </View>
      ) : null}

      <SMSCard style={styles.gridCard}>
        <View style={styles.weekdayRow}>
          {WEEKDAY_LABELS.map((wd) => (
            <Text
              key={wd}
              style={{
                width: '13.5%',
                textAlign: 'center',
                color: theme.colors.textMuted,
                fontSize: 11,
                fontWeight: '700',
              }}
            >
              {wd}
            </Text>
          ))}
        </View>

        {isLoading ? (
          <SMSLoading label="Loading team calendar..." />
        ) : (
          <View style={styles.daysGrid}>
            {calendarDays.map((cell, idx) => {
              if (!cell.isCurrentMonth || !cell.dateStr) {
                return <View key={`empty-${idx}`} style={styles.emptyCell} />;
              }
              const dayEvents = eventsByDate[cell.dateStr] ?? [];
              const isToday = cell.dateStr === todayStr;
              const isSelected = cell.dateStr === selectedDateStr;
              const isBlackout = activeBlackouts.some(
                (b) =>
                  b.startDate.slice(0, 10) <= cell.dateStr! &&
                  b.endDate.slice(0, 10) >= cell.dateStr!,
              );

              return (
                <Pressable
                  key={cell.dateStr}
                  testID={`calendar-day-${cell.dateStr}`}
                  onPress={() => setSelectedDateStr(cell.dateStr!)}
                  style={[
                    styles.dayCell,
                    {
                      borderRadius: theme.radius.md,
                      borderColor: isSelected
                        ? theme.colors.primary
                        : isBlackout
                          ? theme.colors.danger
                          : isToday
                            ? theme.colors.primary
                            : theme.colors.borderSubtle,
                      backgroundColor: isSelected
                        ? theme.colors.primarySoft
                        : isBlackout
                          ? theme.colors.dangerSoft
                          : theme.colors.cardHover,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: isSelected
                        ? theme.colors.primary
                        : theme.colors.textPrimary,
                      fontSize: 12,
                      fontWeight: isToday || isSelected ? '800' : '600',
                    }}
                  >
                    {cell.dayNumber}
                  </Text>
                  <View style={styles.dotsRow}>
                    {dayEvents.length > 0 ? (
                      <View
                        style={[
                          styles.evtDot,
                          { backgroundColor: theme.colors.primary },
                        ]}
                      />
                    ) : null}
                    {isBlackout ? (
                      <View
                        style={[
                          styles.evtDot,
                          { backgroundColor: theme.colors.danger },
                        ]}
                      />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View
              style={[styles.evtDot, { backgroundColor: theme.colors.primary }]}
            />
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Approved Staff Leave
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View
              style={[styles.evtDot, { backgroundColor: theme.colors.danger }]}
            />
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Blackout Window
            </Text>
          </View>
        </View>
      </SMSCard>

      <SMSCard style={styles.detailCard}>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: 14,
            fontWeight: '700',
          }}
        >
          Events on {formatShortDate(selectedDateStr)}
        </Text>

        {selectedDayBlackouts.map((b) => (
          <View
            key={b.id}
            style={[
              styles.eventRow,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text
              style={{
                color: theme.colors.danger,
                fontSize: 12,
                fontWeight: '700',
                flex: 1,
              }}
            >
              Blackout: {b.name}
            </Text>
            <SMSBadge label={b.restrictionType} variant="danger" size="sm" />
          </View>
        ))}

        {selectedDayEvents.length > 0 ? (
          selectedDayEvents.map((evt, idx) => (
            <View
              key={evt.id ?? `${selectedDateStr}-${idx}`}
              style={[
                styles.eventRow,
                {
                  backgroundColor: theme.colors.cardHover,
                  borderColor: theme.colors.borderSubtle,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 12,
                  fontWeight: '700',
                  flex: 1,
                }}
              >
                {evt.staffName || evt.title || 'Staff Leave'}
              </Text>
              <SMSBadge label="On Leave" variant="primary" size="sm" />
            </View>
          ))
        ) : selectedDayBlackouts.length === 0 ? (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            No approved leaves or blackout restrictions on this date.
          </Text>
        ) : null}
      </SMSCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  navCard: { paddingVertical: 10 },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  arrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackoutBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  blackoutText: { flex: 1, gap: 2 },
  gridCard: { gap: 10 },
  weekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  emptyCell: { width: '13.5%', height: 42 },
  dayCell: {
    width: '13.5%',
    height: 42,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  dotsRow: { flexDirection: 'row', gap: 3, height: 6 },
  evtDot: { width: 6, height: 6, borderRadius: 3 },
  legendRow: { flexDirection: 'row', gap: 14, paddingTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  detailCard: { gap: 8 },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
});
