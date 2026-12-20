import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { formatShortDate } from '@/lib/datetime';
import { useSmsTheme } from '@/theme';
import { SMSBottomSheet } from '@/components/ui/SMSBottomSheet';
import { SMSIconButton } from '@/components/ui/SMSIconButton';
import { FieldWrapper } from './FieldWrapper';

export interface SMSDatePickerProps {
  label?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  placeholder?: string;
  value?: Date | null;
  onChange: (date: Date) => void;
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isSameDay(a?: Date | null, b?: Date | null): boolean {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function SMSDatePicker({
  label,
  required,
  helperText,
  error,
  placeholder = 'Select date',
  value,
  onChange,
  minDate,
  maxDate,
  disabled = false,
  containerStyle,
  testID,
}: SMSDatePickerProps) {
  const theme = useSmsTheme();
  const [open, setOpen] = useState(false);
  const [cursorMonth, setCursorMonth] = useState<Date>(
    () => new Date((value ?? new Date()).getFullYear(), (value ?? new Date()).getMonth(), 1),
  );

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(cursorMonth),
    [cursorMonth],
  );

  const daysGrid = useMemo(() => {
    const year = cursorMonth.getFullYear();
    const month = cursorMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(new Date(year, month, d));
    return cells;
  }, [cursorMonth]);

  const isDateDisabled = (candidate: Date): boolean => {
    const day = startOfDay(candidate).getTime();
    if (minDate && day < startOfDay(minDate).getTime()) return true;
    if (maxDate && day > startOfDay(maxDate).getTime()) return true;
    return false;
  };

  return (
    <FieldWrapper
      label={label}
      required={required}
      helperText={helperText}
      error={error}
      containerStyle={containerStyle}
    >
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label ?? placeholder}
        disabled={disabled}
        onPress={() => {
          const base = value ?? new Date();
          setCursorMonth(new Date(base.getFullYear(), base.getMonth(), 1));
          setOpen(true);
        }}
        style={[
          styles.trigger,
          {
            minHeight: theme.touchTargets.buttonHeightMd,
            borderRadius: theme.radius.md,
            borderColor: error ? theme.colors.danger : theme.colors.border,
            backgroundColor: disabled ? theme.colors.cardHover : theme.colors.input,
            opacity: disabled ? 0.65 : 1,
          },
        ]}
      >
        <Text
          style={{
            color: value ? theme.colors.textPrimary : theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.base,
          }}
        >
          {value ? formatShortDate(value) : placeholder}
        </Text>
        <Calendar size={18} color={theme.colors.textMuted} />
      </Pressable>

      <SMSBottomSheet visible={open} onClose={() => setOpen(false)} title={label ?? 'Choose Date'}>
        <View style={styles.monthBar}>
          <SMSIconButton
            size="sm"
            variant="outline"
            accessibilityLabel="Previous month"
            onPress={() =>
              setCursorMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
            }
            icon={<ChevronLeft size={18} color={theme.colors.textPrimary} />}
          />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.base,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            {monthLabel}
          </Text>
          <SMSIconButton
            size="sm"
            variant="outline"
            accessibilityLabel="Next month"
            onPress={() =>
              setCursorMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
            }
            icon={<ChevronRight size={18} color={theme.colors.textPrimary} />}
          />
        </View>

        <View style={styles.weekdayRow}>
          {WEEKDAYS.map((day) => (
            <Text
              key={day}
              style={[
                styles.weekdayCell,
                {
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.semibold,
                },
              ]}
            >
              {day}
            </Text>
          ))}
        </View>

        <View style={styles.grid}>
          {daysGrid.map((cell, idx) => {
            if (!cell) return <View key={`empty-${idx}`} style={styles.dayCell} />;
            const selected = isSameDay(cell, value);
            const blocked = isDateDisabled(cell);
            return (
              <Pressable
                key={cell.toISOString()}
                accessibilityRole="button"
                accessibilityLabel={formatShortDate(cell)}
                accessibilityState={{ selected, disabled: blocked }}
                disabled={blocked}
                onPress={() => {
                  onChange(cell);
                  setOpen(false);
                }}
                style={[
                  styles.dayCell,
                  {
                    borderRadius: theme.radius.md,
                    backgroundColor: selected ? theme.colors.primary : 'transparent',
                    opacity: blocked ? 0.35 : 1,
                  },
                ]}
              >
                <Text
                  style={{
                    color: selected ? theme.colors.onPrimary : theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.md,
                    fontWeight: selected
                      ? theme.typography.fontWeights.bold
                      : theme.typography.fontWeights.medium,
                  }}
                >
                  {cell.getDate()}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SMSBottomSheet>
    </FieldWrapper>
  );
}

export const DatePickerField = SMSDatePicker;

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.25,
    paddingHorizontal: 14,
  },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  weekdayRow: { flexDirection: 'row', marginBottom: 8 },
  weekdayCell: { width: '14.285%', textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.285%', height: 42, alignItems: 'center', justifyContent: 'center', marginVertical: 2 },
});
