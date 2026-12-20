import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { runtimeConfig } from '@/config';
import { useAuth, useNetworkStatus } from '@/hooks';
import { useSmsTheme } from '@/theme';
import { SMSBadge, SMSCard } from '@/components/ui';
import { SMSHeader, SMSScreen } from '@/components/layout';

export interface FeaturePlaceholderScreenProps {
  title: string;
  subtitle?: string;
  moduleTag?: string;
  description: string;
  onBackPress?: () => void;
  children?: ReactNode;
}

export function FeaturePlaceholderScreen({
  title,
  subtitle,
  moduleTag = 'Phase 1 Foundation',
  description,
  onBackPress,
  children,
}: FeaturePlaceholderScreenProps) {
  const theme = useSmsTheme();
  const { user } = useAuth();
  const { isOffline } = useNetworkStatus();

  const resolvedSubtitle =
    subtitle ??
    (user?.organizationName ? `${user.organizationName} • ${user.role}` : 'SalonFlow Pro');

  return (
    <SMSScreen
      scrollable
      isOffline={isOffline}
      header={<SMSHeader title={title} subtitle={resolvedSubtitle} onBackPress={onBackPress} />}
    >
      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.badges}>
          <SMSBadge label={moduleTag} variant="primary" size="sm" showDot />
          <SMSBadge label={runtimeConfig.env.toUpperCase()} variant="gold" size="sm" />
          {user?.role ? <SMSBadge label={user.role} variant="neutral" size="sm" /> : null}
        </View>
        <Text
          style={{
            marginTop: 12,
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.xl,
            fontWeight: theme.typography.fontWeights.bold,
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            marginTop: 6,
            color: theme.colors.textSecondary,
            fontSize: theme.typography.fontSizes.md,
            lineHeight: 21,
          }}
        >
          {description}
        </Text>
        {children ? <View style={styles.slot}>{children}</View> : null}
      </SMSCard>
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: { marginTop: 16 },
});
