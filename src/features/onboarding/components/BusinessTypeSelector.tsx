import type { ComponentType } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Building2,
  Check,
  Flower2,
  HeartPulse,
  Scissors,
  Sparkles,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import type { BusinessTypeValue } from '../types';
import { BUSINESS_TYPE_OPTIONS } from '../utils/constants';

export interface BusinessTypeSelectorProps {
  value: BusinessTypeValue;
  onChange: (value: BusinessTypeValue) => void;
  error?: string;
  disabled?: boolean;
}

const ICON_MAP: Record<BusinessTypeValue, ComponentType<{ size?: number; color?: string }>> = {
  salon: Sparkles,
  spa: Flower2,
  unisex_salon: Users,
  barbershop: Scissors,
  wellness_center: HeartPulse,
  other: Building2,
};

export function BusinessTypeSelector({
  value,
  onChange,
  error,
  disabled = false,
}: BusinessTypeSelectorProps) {
  const theme = useSmsTheme();

  return (
    <View style={styles.wrapper}>
      <Text
        style={{
          color: theme.colors.textSecondary,
          fontSize: theme.typography.fontSizes.sm,
          fontWeight: theme.typography.fontWeights.semibold,
          marginBottom: 8,
        }}
      >
        Business Type <Text style={{ color: theme.colors.danger }}>*</Text>
      </Text>

      <View style={styles.grid}>
        {BUSINESS_TYPE_OPTIONS.map((option) => {
          const isSelected = option.value === value;
          const IconComponent = ICON_MAP[option.value];
          return (
            <Pressable
              key={option.value}
              testID={`business-type-${option.value}`}
              accessibilityRole="radio"
              accessibilityLabel={`${option.label}: ${option.description}`}
              accessibilityState={{ selected: isSelected, disabled }}
              disabled={disabled}
              onPress={() => onChange(option.value)}
              style={[
                styles.card,
                {
                  borderRadius: theme.radius.md,
                  borderColor: isSelected
                    ? theme.colors.primary
                    : error
                      ? theme.colors.danger
                      : theme.colors.border,
                  backgroundColor: isSelected ? theme.colors.primarySoft : theme.colors.input,
                  opacity: disabled ? 0.65 : 1,
                },
              ]}
            >
              <View style={styles.cardTop}>
                <IconComponent
                  size={18}
                  color={isSelected ? theme.colors.primary : theme.colors.textMuted}
                />
                {isSelected ? (
                  <View
                    style={[
                      styles.checkDot,
                      { backgroundColor: theme.colors.primary },
                    ]}
                  >
                    <Check size={11} strokeWidth={3} color={theme.colors.onPrimary} />
                  </View>
                ) : null}
              </View>

              <Text
                style={{
                  marginTop: 8,
                  color: isSelected ? theme.colors.primary : theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.semibold,
                }}
              >
                {option.label}
              </Text>
              <Text
                numberOfLines={2}
                style={{
                  marginTop: 2,
                  color: theme.colors.textMuted,
                  fontSize: 11,
                  lineHeight: 14,
                }}
              >
                {option.description}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {error ? (
        <Text
          accessibilityRole="alert"
          style={{
            marginTop: 6,
            color: theme.colors.danger,
            fontSize: theme.typography.fontSizes.xs,
            fontWeight: theme.typography.fontWeights.medium,
          }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  card: {
    width: '48%',
    minHeight: 92,
    padding: 12,
    borderWidth: 1.5,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  checkDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
