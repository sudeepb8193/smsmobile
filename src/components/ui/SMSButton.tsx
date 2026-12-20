import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSmsTheme } from '@/theme';

export type SMSButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'gold';

export type SMSButtonSize = 'sm' | 'md' | 'lg';

export interface SMSButtonProps {
  title: string;
  onPress?: (event: GestureResponderEvent) => void;
  variant?: SMSButtonVariant;
  size?: SMSButtonSize;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  testID?: string;
}

export function SMSButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  style,
  textStyle,
  accessibilityLabel,
  testID,
}: SMSButtonProps) {
  const theme = useSmsTheme();
  const isDisabled = disabled || loading;

  const minHeight =
    size === 'sm'
      ? theme.touchTargets.buttonHeightSm
      : size === 'lg'
        ? theme.touchTargets.buttonHeightLg
        : theme.touchTargets.buttonHeightMd;

  const horizontalPadding = size === 'sm' ? 14 : size === 'lg' ? 22 : 18;
  const fontSize =
    size === 'sm'
      ? theme.typography.fontSizes.sm
      : size === 'lg'
        ? theme.typography.fontSizes.lg
        : theme.typography.fontSizes.md;

  const paletteMap: Record<
    SMSButtonVariant,
    { bg: string; pressedBg: string; border: string; text: string }
  > = {
    primary: {
      bg: theme.colors.primary,
      pressedBg: theme.colors.primaryHover,
      border: theme.colors.primary,
      text: theme.colors.onPrimary,
    },
    secondary: {
      bg: theme.colors.primarySoft,
      pressedBg: theme.colors.primaryBorder,
      border: theme.colors.primaryBorder,
      text: theme.isDark ? theme.colors.primaryScale[200] : theme.colors.primaryDeep,
    },
    outline: {
      bg: 'transparent',
      pressedBg: theme.colors.cardHover,
      border: theme.colors.border,
      text: theme.colors.textPrimary,
    },
    ghost: {
      bg: 'transparent',
      pressedBg: theme.colors.cardHover,
      border: 'transparent',
      text: theme.colors.primary,
    },
    danger: {
      bg: theme.colors.danger,
      pressedBg: '#DC2626',
      border: theme.colors.danger,
      text: '#FFFFFF',
    },
    gold: {
      bg: theme.colors.gold,
      pressedBg: '#B45309',
      border: theme.colors.gold,
      text: '#0F172A',
    },
  };

  const palette = paletteMap[variant];

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight,
          paddingHorizontal: horizontalPadding,
          borderRadius: theme.radius.md,
          backgroundColor: pressed && !isDisabled ? palette.pressedBg : palette.bg,
          borderColor: palette.border,
          opacity: isDisabled ? 0.55 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
        variant === 'primary' && !isDisabled ? theme.shadows.brandGlow : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : (
        <View style={styles.content}>
          {leftIcon ? <View style={styles.iconLeft}>{leftIcon}</View> : null}
          <Text
            numberOfLines={1}
            style={[
              styles.label,
              {
                color: palette.text,
                fontSize,
                fontWeight: theme.typography.fontWeights.semibold,
              },
              textStyle,
            ]}
          >
            {title}
          </Text>
          {rightIcon ? <View style={styles.iconRight}>{rightIcon}</View> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLeft: { marginRight: 8 },
  iconRight: { marginLeft: 8 },
  label: { textAlign: 'center' },
});
