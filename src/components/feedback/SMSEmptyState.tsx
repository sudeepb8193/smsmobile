import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Inbox } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton } from '@/components/ui/SMSButton';

export interface SMSEmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSEmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  style,
  testID,
}: SMSEmptyStateProps) {
  const theme = useSmsTheme();

  return (
    <View testID={testID} style={[styles.container, style]}>
      <View
        style={[
          styles.iconWrap,
          {
            backgroundColor: theme.colors.primarySoft,
            borderColor: theme.colors.primaryBorder,
          },
        ]}
      >
        {icon ?? <Inbox size={28} color={theme.colors.primary} />}
      </View>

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

      {description ? (
        <Text
          style={[
            styles.description,
            {
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSizes.md,
            },
          ]}
        >
          {description}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <SMSButton
          title={actionLabel}
          onPress={onAction}
          variant="primary"
          size="md"
          style={styles.button}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32, paddingHorizontal: 24 },
  iconWrap: { width: 64, height: 64, borderRadius: 32, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { textAlign: 'center', marginBottom: 6 },
  description: { textAlign: 'center', lineHeight: 20, maxWidth: 300 },
  button: { marginTop: 18 },
});
