import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSmsTheme } from '@/theme';

export type SMSIconButtonVariant = 'default' | 'primary' | 'outline' | 'ghost' | 'danger';
export type SMSIconButtonSize = 'sm' | 'md' | 'lg';

export interface SMSIconButtonProps {
  icon: ReactNode;
  onPress?: (event: GestureResponderEvent) => void;
  accessibilityLabel: string;
  variant?: SMSIconButtonVariant;
  size?: SMSIconButtonSize;
  disabled?: boolean;
  loading?: boolean;
  showBadgeDot?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSIconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'default',
  size = 'md',
  disabled = false,
  loading = false,
  showBadgeDot = false,
  style,
  testID,
}: SMSIconButtonProps) {
  const theme = useSmsTheme();
  const isDisabled = disabled || loading;

  const dimension =
    size === 'sm'
      ? theme.touchTargets.iconButtonSm
      : size === 'lg'
        ? theme.touchTargets.iconButtonLg
        : theme.touchTargets.iconButtonMd;

  const variantStyles: Record<SMSIconButtonVariant, { bg: string; border: string; indicator: string }> = {
    default: {
      bg: theme.colors.surface,
      border: theme.colors.border,
      indicator: theme.colors.textPrimary,
    },
    primary: {
      bg: theme.colors.primary,
      border: theme.colors.primary,
      indicator: theme.colors.onPrimary,
    },
    outline: {
      bg: 'transparent',
      border: theme.colors.border,
      indicator: theme.colors.textPrimary,
    },
    ghost: {
      bg: 'transparent',
      border: 'transparent',
      indicator: theme.colors.textPrimary,
    },
    danger: {
      bg: theme.colors.dangerSoft,
      border: theme.colors.danger,
      indicator: theme.colors.danger,
    },
  };

  const resolved = variantStyles[variant];

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          width: dimension,
          height: dimension,
          borderRadius: theme.radius.md,
          backgroundColor: resolved.bg,
          borderColor: resolved.border,
          opacity: isDisabled ? 0.5 : pressed ? 0.78 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={resolved.indicator} /> : icon}
      {showBadgeDot ? (
        <View
          style={[
            styles.badgeDot,
            {
              backgroundColor: theme.colors.gold,
              borderColor: theme.colors.surface,
            },
          ]}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
});
