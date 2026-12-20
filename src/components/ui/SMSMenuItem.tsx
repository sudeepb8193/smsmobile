import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge } from './SMSBadge';

export type SMSMenuItemTone = 'default' | 'primary' | 'danger';

export interface SMSMenuItemIconRenderProps {
  color: string;
  size: number;
}

export interface SMSMenuItemProps {
  title: string;
  subtitle?: string;
  icon: ReactNode | ((props: SMSMenuItemIconRenderProps) => ReactNode);
  onPress: (event: GestureResponderEvent) => void;
  badge?: string;
  tone?: SMSMenuItemTone;
  showChevron?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Rounded menu row with a soft-tinted circular icon badge, title, optional subtitle/badge,
 * and right navigation chevron matching the SMS mobile design system.
 */
export function SMSMenuItem({
  title,
  subtitle,
  icon,
  onPress,
  badge,
  tone = 'default',
  showChevron = true,
  disabled = false,
  accessibilityLabel,
  style,
  testID,
}: SMSMenuItemProps) {
  const theme = useSmsTheme();

  const isDanger = tone === 'danger';
  const iconColor = isDanger ? theme.colors.danger : theme.colors.primary;
  const iconBg = isDanger
    ? theme.colors.dangerSoft
    : theme.isDark
      ? theme.colors.primarySoft
      : theme.colors.primaryScale[100];
  const titleColor = isDanger ? theme.colors.danger : theme.colors.textPrimary;
  const borderColor = isDanger ? theme.colors.dangerSoft : theme.colors.borderSubtle;
  const chevronColor = isDanger ? theme.colors.danger : theme.colors.textMuted;

  const renderedIcon =
    typeof icon === 'function' ? icon({ color: iconColor, size: 20 }) : icon;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed && !disabled ? theme.colors.cardHover : theme.colors.card,
          borderColor,
          borderRadius: theme.radius.lg,
          opacity: disabled ? 0.55 : pressed ? 0.94 : 1,
        },
        theme.shadows.sm,
        style,
      ]}
    >
      <View style={[styles.iconBadge, { backgroundColor: iconBg }]}>{renderedIcon}</View>

      <View style={styles.content}>
        <Text
          numberOfLines={1}
          style={[
            styles.title,
            {
              color: titleColor,
              fontSize: theme.typography.fontSizes.md,
              fontWeight: theme.typography.fontWeights.semibold,
            },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={1}
            style={[
              styles.subtitle,
              {
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
              },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      {badge ? (
        <SMSBadge
          label={badge}
          variant={isDanger ? 'danger' : 'primary'}
          size="sm"
          style={styles.badge}
        />
      ) : null}

      {showChevron ? <ChevronRight size={18} color={chevronColor} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    marginLeft: 14,
    marginRight: 8,
  },
  title: {
    lineHeight: 20,
  },
  subtitle: {
    marginTop: 2,
    lineHeight: 16,
  },
  badge: {
    marginRight: 8,
  },
});
