import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSmsTheme } from '@/theme';

export type SMSBadgeVariant =
  | 'primary'
  | 'gold'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral';

export type SMSBadgeSize = 'sm' | 'md';

export interface SMSBadgeProps {
  label: string;
  variant?: SMSBadgeVariant;
  size?: SMSBadgeSize;
  showDot?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSBadge({
  label,
  variant = 'primary',
  size = 'md',
  showDot = false,
  style,
  testID,
}: SMSBadgeProps) {
  const theme = useSmsTheme();

  const toneMap: Record<SMSBadgeVariant, { bg: string; text: string; dot: string }> = {
    primary: {
      bg: theme.colors.primarySoft,
      text: theme.isDark ? theme.colors.primaryScale[200] : theme.colors.primaryDeep,
      dot: theme.colors.primary,
    },
    gold: { bg: theme.colors.goldSoft, text: theme.colors.goldText, dot: theme.colors.gold },
    success: { bg: theme.colors.successSoft, text: theme.colors.success, dot: theme.colors.success },
    warning: { bg: theme.colors.warningSoft, text: theme.colors.warning, dot: theme.colors.warning },
    danger: { bg: theme.colors.dangerSoft, text: theme.colors.danger, dot: theme.colors.danger },
    info: { bg: theme.colors.infoSoft, text: theme.colors.info, dot: theme.colors.info },
    neutral: {
      bg: theme.colors.cardHover,
      text: theme.colors.textSecondary,
      dot: theme.colors.textMuted,
    },
  };

  const tone = toneMap[variant];

  return (
    <View
      testID={testID}
      style={[
        styles.badge,
        {
          backgroundColor: tone.bg,
          borderRadius: theme.radius.pill,
          paddingHorizontal: size === 'sm' ? 8 : 10,
          paddingVertical: size === 'sm' ? 2 : 4,
        },
        style,
      ]}
    >
      {showDot ? <View style={[styles.dot, { backgroundColor: tone.dot }]} /> : null}
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          {
            color: tone.text,
            fontSize: size === 'sm' ? 11 : theme.typography.fontSizes.sm,
            fontWeight: theme.typography.fontWeights.semibold,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  label: { letterSpacing: 0.1 },
});
