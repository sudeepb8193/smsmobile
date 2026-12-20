import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WifiOff } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { KeyboardAvoiding } from './KeyboardAndActions';

export interface SMSScreenProps {
  children: ReactNode;
  scrollable?: boolean;
  keyboardAware?: boolean;
  isOffline?: boolean;
  padded?: boolean;
  safeTop?: boolean;
  safeBottom?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

export function SMSScreen({
  children,
  scrollable = false,
  keyboardAware = false,
  isOffline = false,
  padded = true,
  safeTop = false,
  safeBottom = true,
  header,
  footer,
  style,
  contentStyle,
}: SMSScreenProps) {
  const theme = useSmsTheme();
  const insets = useSafeAreaInsets();

  const body = scrollable ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        padded ? { padding: theme.spacing.base } : null,
        safeBottom && !footer ? { paddingBottom: Math.max(insets.bottom, theme.spacing.lg) } : null,
        contentStyle,
      ]}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      style={[
        styles.flex,
        padded ? { padding: theme.spacing.base } : null,
        safeBottom && !footer ? { paddingBottom: Math.max(insets.bottom, theme.spacing.base) } : null,
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  const wrappedBody = keyboardAware ? <KeyboardAvoiding>{body}</KeyboardAvoiding> : body;

  return (
    <View
      style={[
        styles.flex,
        {
          backgroundColor: theme.colors.background,
          paddingTop: safeTop ? insets.top : 0,
        },
        style,
      ]}
    >
      {header}
      {isOffline ? (
        <View
          accessibilityRole="alert"
          style={[
            styles.offlineBanner,
            {
              backgroundColor: theme.colors.warningSoft,
              borderBottomColor: theme.colors.warning,
            },
          ]}
        >
          <WifiOff size={14} color={theme.colors.warning} />
          <Text
            style={{
              marginLeft: 8,
              color: theme.colors.warning,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.semibold,
            }}
          >
            You are offline. Changes may not sync until connection is restored.
          </Text>
        </View>
      ) : null}
      {wrappedBody}
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
