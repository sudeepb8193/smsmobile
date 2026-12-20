import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSmsTheme } from '@/theme';

export interface SMSLoadingProps {
  label?: string;
  size?: 'small' | 'large';
  fullScreen?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSLoading({
  label,
  size = 'large',
  fullScreen = false,
  style,
  testID,
}: SMSLoadingProps) {
  const theme = useSmsTheme();

  return (
    <View
      testID={testID}
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? 'Loading'}
      style={[
        styles.container,
        fullScreen ? [styles.fullScreen, { backgroundColor: theme.colors.background }] : null,
        style,
      ]}
    >
      <ActivityIndicator size={size} color={theme.colors.primary} />
      {label ? (
        <Text
          style={{
            marginTop: 12,
            color: theme.colors.textSecondary,
            fontSize: theme.typography.fontSizes.md,
            fontWeight: theme.typography.fontWeights.medium,
          }}
        >
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', padding: 20 },
  fullScreen: { flex: 1 },
});
