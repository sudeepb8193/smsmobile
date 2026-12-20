import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSmsTheme } from '@/theme';

export type SMSCardVariant = 'elevated' | 'outlined' | 'filled' | 'accent';

export interface SMSCardProps {
  children: ReactNode;
  variant?: SMSCardVariant;
  padded?: boolean;
  onPress?: (event: GestureResponderEvent) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSCard({
  children,
  variant = 'elevated',
  padded = true,
  onPress,
  disabled = false,
  accessibilityLabel,
  style,
  testID,
}: SMSCardProps) {
  const theme = useSmsTheme();

  const cardColors: Record<SMSCardVariant, { bg: string; border: string }> = {
    elevated: { bg: theme.colors.card, border: theme.colors.borderSubtle },
    outlined: { bg: theme.colors.card, border: theme.colors.border },
    filled: { bg: theme.colors.cardHover, border: 'transparent' },
    accent: { bg: theme.colors.primarySoft, border: theme.colors.primaryBorder },
  };

  const palette = cardColors[variant];
  const baseStyle: ViewStyle = {
    backgroundColor: palette.bg,
    borderColor: palette.border,
    borderWidth: variant === 'filled' ? 0 : 1,
    borderRadius: theme.radius.lg,
    padding: padded ? theme.spacing.base : 0,
  };

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          baseStyle,
          variant === 'elevated' ? theme.shadows.sm : null,
          pressed && !disabled ? { opacity: 0.9 } : null,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.card,
        baseStyle,
        variant === 'elevated' ? theme.shadows.sm : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
});
