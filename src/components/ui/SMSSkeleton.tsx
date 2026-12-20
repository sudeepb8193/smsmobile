import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSmsTheme } from '@/theme';

export interface SMSSkeletonProps {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSSkeleton({
  width = '100%',
  height = 16,
  borderRadius,
  style,
  testID,
}: SMSSkeletonProps) {
  const theme = useSmsTheme();
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.9, { duration: 750, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.45, { duration: 750, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      testID={testID}
      accessibilityLabel="Loading placeholder"
      style={[
        {
          width,
          height,
          borderRadius: borderRadius ?? theme.radius.sm,
          backgroundColor: theme.colors.skeletonBase,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

export function SMSSkeletonCard({ style }: { style?: StyleProp<ViewStyle> }) {
  const theme = useSmsTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.borderSubtle,
          borderRadius: theme.radius.lg,
        },
        style,
      ]}
    >
      <View style={styles.row}>
        <SMSSkeleton width={44} height={44} borderRadius={22} />
        <View style={styles.col}>
          <SMSSkeleton width="65%" height={14} />
          <SMSSkeleton width="42%" height={12} style={{ marginTop: 8 }} />
        </View>
      </View>
      <SMSSkeleton width="100%" height={12} style={{ marginTop: 14 }} />
      <SMSSkeleton width="78%" height={12} style={{ marginTop: 8 }} />
    </View>
  );
}

export function SMSSkeletonListItem({ style }: { style?: StyleProp<ViewStyle> }) {
  const theme = useSmsTheme();
  return (
    <View
      style={[
        styles.listItem,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.borderSubtle,
          borderRadius: theme.radius.md,
        },
        style,
      ]}
    >
      <SMSSkeleton width={40} height={40} borderRadius={theme.radius.md} />
      <View style={styles.col}>
        <SMSSkeleton width="55%" height={14} />
        <SMSSkeleton width="38%" height={11} style={{ marginTop: 6 }} />
      </View>
      <SMSSkeleton width={56} height={24} borderRadius={theme.radius.pill} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, padding: 16 },
  listItem: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, padding: 12 },
  row: { flexDirection: 'row', alignItems: 'center' },
  col: { flex: 1, marginLeft: 12 },
});
