import { useId, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { ChevronLeft } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';

export type AppHeaderVariant = 'gradient' | 'surface' | 'transparent';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onBackPress?: () => void;
  leftAction?: ReactNode;
  rightAction?: ReactNode;
  variant?: AppHeaderVariant;
  transparent?: boolean;
  gradientColors?: readonly [string, string, ...string[]];
  roundedBottom?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Shared SMS curved gradient application header with safe-area top inset,
 * circular white back button, centered title, and optional right action slot.
 */
export function AppHeader({
  title,
  subtitle,
  onBackPress,
  leftAction,
  rightAction,
  variant = 'gradient',
  transparent = false,
  gradientColors,
  roundedBottom = true,
  style,
  testID,
}: AppHeaderProps) {
  const theme = useSmsTheme();
  const insets = useSafeAreaInsets();
  const rawGradientId = useId();
  const gradientId = `app-header-grad-${rawGradientId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const resolvedVariant: AppHeaderVariant = transparent ? 'transparent' : variant;
  const isGradient = resolvedVariant === 'gradient';
  const isTransparent = resolvedVariant === 'transparent';

  const stops: readonly [string, string, ...string[]] = gradientColors ?? [
    theme.isDark ? theme.colors.primaryScale[700] : theme.colors.primaryScale[600],
    theme.isDark ? theme.colors.primaryScale[900] : theme.colors.primaryScale[800],
    theme.colors.primaryScale[950],
  ];

  const titleColor = isGradient ? '#FFFFFF' : theme.colors.textPrimary;
  const subtitleColor = isGradient ? 'rgba(243, 232, 255, 0.88)' : theme.colors.textMuted;
  const backCircleBg = isGradient ? '#FFFFFF' : theme.colors.cardHover;
  const backIconColor = isGradient ? theme.colors.primaryScale[800] : theme.colors.textPrimary;
  const bottomRadius = !isTransparent && roundedBottom ? 22 : 0;

  return (
    <View
      testID={testID ?? 'app-header'}
      style={[
        styles.wrapper,
        {
          paddingTop: Math.max(insets.top + 8, theme.spacing.base),
          borderBottomLeftRadius: bottomRadius,
          borderBottomRightRadius: bottomRadius,
          backgroundColor: isTransparent
            ? 'transparent'
            : isGradient
              ? stops[1]
              : theme.colors.surface,
          borderBottomColor: resolvedVariant === 'surface' ? theme.colors.borderSubtle : 'transparent',
          borderBottomWidth: resolvedVariant === 'surface' ? StyleSheet.hairlineWidth : 0,
        },
        isGradient ? theme.shadows.md : null,
        style,
      ]}
    >
      {isGradient ? (
        <StatusBar style="light" />
      ) : resolvedVariant === 'surface' ? (
        <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      ) : null}

      {isGradient ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                {stops.map((color, index) => {
                  const offsetPercent =
                    stops.length === 1
                      ? '0%'
                      : `${Math.round((index / (stops.length - 1)) * 100)}%`;
                  return <Stop key={`${offsetPercent}-${index}`} offset={offsetPercent} stopColor={color} />;
                })}
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`} />
          </Svg>
        </View>
      ) : null}

      <View style={styles.row}>
        <View style={styles.sideLeft}>
          {onBackPress ? (
            <Pressable
              testID="app-header-back-button"
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={8}
              onPress={onBackPress}
              style={({ pressed }) => [
                styles.backCircle,
                {
                  backgroundColor: backCircleBg,
                  opacity: pressed ? 0.84 : 1,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
                theme.shadows.sm,
              ]}
            >
              <ChevronLeft size={20} strokeWidth={2.5} color={backIconColor} />
            </Pressable>
          ) : (
            leftAction ?? null
          )}
        </View>

        <View style={styles.center}>
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              {
                color: titleColor,
                fontSize: theme.typography.fontSizes.lg,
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
                  color: subtitleColor,
                  fontSize: theme.typography.fontSizes.xs,
                },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={styles.sideRight}>{rightAction ?? null}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  row: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sideLeft: {
    minWidth: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  backCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  title: {
    textAlign: 'center',
    letterSpacing: 0.15,
  },
  subtitle: {
    marginTop: 2,
    textAlign: 'center',
  },
  sideRight: {
    minWidth: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
});
