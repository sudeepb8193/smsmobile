import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Clock } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBottomSheet } from '@/components/ui/SMSBottomSheet';
import { FieldWrapper } from './FieldWrapper';

export interface SMSTimeValue {
  hours: number;
  minutes: number;
}

export interface SMSTimePickerProps {
  label?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  placeholder?: string;
  value?: SMSTimeValue | null;
  onChange: (value: SMSTimeValue) => void;
  minuteStep?: 5 | 10 | 15 | 30;
  startHour?: number;
  endHour?: number;
  disabled?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

function formatTimeLabel(t: SMSTimeValue): string {
  const period = t.hours >= 12 ? 'PM' : 'AM';
  const hour12 = t.hours % 12 === 0 ? 12 : t.hours % 12;
  return `${hour12}:${String(t.minutes).padStart(2, '0')} ${period}`;
}

export function SMSTimePicker({
  label,
  required,
  helperText,
  error,
  placeholder = 'Select time',
  value,
  onChange,
  minuteStep = 15,
  startHour = 8,
  endHour = 21,
  disabled = false,
  containerStyle,
  testID,
}: SMSTimePickerProps) {
  const theme = useSmsTheme();
  const [open, setOpen] = useState(false);

  const slots = useMemo(() => {
    const list: SMSTimeValue[] = [];
    for (let h = startHour; h <= endHour; h += 1) {
      for (let m = 0; m < 60; m += minuteStep) {
        if (h === endHour && m > 0) continue;
        list.push({ hours: h, minutes: m });
      }
    }
    return list;
  }, [startHour, endHour, minuteStep]);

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
        onPress={() => setOpen(true)}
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
          {value ? formatTimeLabel(value) : placeholder}
        </Text>
        <Clock size={18} color={theme.colors.textMuted} />
      </Pressable>

      <SMSBottomSheet visible={open} onClose={() => setOpen(false)} title={label ?? 'Choose Time'}>
        <View style={styles.slotsGrid}>
          {slots.map((slot) => {
            const isSelected = value?.hours === slot.hours && value?.minutes === slot.minutes;
            const slotLabel = formatTimeLabel(slot);
            return (
              <Pressable
                key={`${slot.hours}:${slot.minutes}`}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  onChange(slot);
                  setOpen(false);
                }}
                style={[
                  styles.slotChip,
                  {
                    borderRadius: theme.radius.md,
                    borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                    backgroundColor: isSelected ? theme.colors.primarySoft : theme.colors.surface,
                  },
                ]}
              >
                <Text
                  style={{
                    color: isSelected ? theme.colors.primary : theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: isSelected
                      ? theme.typography.fontWeights.bold
                      : theme.typography.fontWeights.medium,
                  }}
                >
                  {slotLabel}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SMSBottomSheet>
    </FieldWrapper>
  );
}

export const TimeField = SMSTimePicker;

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.25,
    paddingHorizontal: 14,
  },
  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  slotChip: {
    width: '30.5%',
    minHeight: 42,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
});
