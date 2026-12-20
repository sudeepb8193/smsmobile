import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';

export type SMSToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface SMSToastProps {
  visible: boolean;
  message: string;
  title?: string;
  variant?: SMSToastVariant;
  durationMs?: number;
  bottomOffset?: number;
  onDismiss: () => void;
  testID?: string;
}

export function SMSToast({
  visible,
  message,
  title,
  variant = 'info',
  durationMs = 3200,
  bottomOffset = 16,
  onDismiss,
  testID,
}: SMSToastProps) {
  const theme = useSmsTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!visible || durationMs <= 0) return undefined;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [visible, durationMs, onDismiss, message]);

  if (!visible) return null;

  const toneMap: Record<SMSToastVariant, { accent: string; Icon: typeof Info }> = {
    info: { accent: theme.colors.primary, Icon: Info },
    success: { accent: theme.colors.success, Icon: CheckCircle2 },
    warning: { accent: theme.colors.gold, Icon: AlertTriangle },
    error: { accent: theme.colors.danger, Icon: AlertCircle },
  };

  const { accent, Icon } = toneMap[variant];

  return (
    <View
      pointerEvents="box-none"
      style={[styles.host, { bottom: Math.max(insets.bottom, 12) + bottomOffset }]}
    >
      <View
        testID={testID}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.toast,
          theme.shadows.lg,
          {
            backgroundColor: theme.isDark ? theme.colors.cardElevated : '#18181D',
            borderColor: accent,
            borderRadius: theme.radius.lg,
          },
        ]}
      >
        <View style={styles.iconWrap}>
          <Icon size={18} color={accent} />
        </View>
        <View style={styles.content}>
          {title ? (
            <Text style={[styles.title, { fontSize: theme.typography.fontSizes.sm }]}>{title}</Text>
          ) : null}
          <Text style={[styles.message, { fontSize: theme.typography.fontSizes.sm }]}>{message}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
          onPress={onDismiss}
          style={styles.close}
        >
          <X size={16} color="#9E9EA7" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 16, right: 16, alignItems: 'center', zIndex: 999 },
  toast: {
    width: '100%',
    maxWidth: 440,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  iconWrap: { marginRight: 10 },
  content: { flex: 1 },
  title: { color: '#FFFFFF', fontWeight: '700', marginBottom: 2 },
  message: { color: '#F2F2F5', lineHeight: 18 },
  close: { marginLeft: 8, padding: 4 },
});
