import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge } from '@/components/ui/SMSBadge';
import { SMSButton } from '@/components/ui/SMSButton';

export interface SMSErrorStateProps {
  title?: string;
  message: string;
  errorCode?: string;
  retryLabel?: string;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSErrorState({
  title = 'Something went wrong',
  message,
  errorCode,
  retryLabel = 'Try Again',
  onRetry,
  style,
  testID,
}: SMSErrorStateProps) {
  const theme = useSmsTheme();

  return (
    <View testID={testID} accessibilityRole="alert" style={[styles.container, style]}>
      <View style={[styles.iconWrap, { backgroundColor: theme.colors.dangerSoft }]}>
        <AlertTriangle size={28} color={theme.colors.danger} />
      </View>

      {errorCode ? <SMSBadge label={errorCode} variant="danger" size="sm" style={styles.codeBadge} /> : null}

      <Text
        style={[
          styles.title,
          {
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.lg,
            fontWeight: theme.typography.fontWeights.bold,
          },
        ]}
      >
        {title}
      </Text>

      <Text
        style={[
          styles.message,
          { color: theme.colors.textSecondary, fontSize: theme.typography.fontSizes.md },
        ]}
      >
        {message}
      </Text>

      {onRetry ? (
        <SMSButton title={retryLabel} onPress={onRetry} variant="outline" size="md" style={styles.button} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32, paddingHorizontal: 24 },
  iconWrap: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  codeBadge: { marginBottom: 10 },
  title: { textAlign: 'center', marginBottom: 6 },
  message: { textAlign: 'center', lineHeight: 20, maxWidth: 320 },
  button: { marginTop: 18 },
});
