import { StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Info, KeyRound, ShieldAlert } from 'lucide-react-native';
import { useAuth } from '@/hooks';
import { useSmsTheme } from '@/theme';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import { SMSEmptyState, SMSErrorState } from '@/components/feedback';
import { SMSHeader, SMSScreen } from '@/components/layout';

export { LoginScreen } from './LoginScreen';
export { RegisterScreen } from './RegisterScreen';

export function ForgotPasswordScreen() {
  const router = useRouter();
  const theme = useSmsTheme();

  return (
    <SMSScreen
      scrollable
      header={
        <SMSHeader
          title="Password Assistance"
          subtitle="Account Recovery"
          onBackPress={() => router.back()}
        />
      }
    >
      <View style={styles.container}>
        <SMSCard variant="elevated">
          <View style={styles.badgeRow}>
            <SMSBadge label="Backend Support Pending" variant="warning" showDot />
          </View>

          <View style={styles.iconHeading}>
            <KeyRound size={24} color={theme.colors.primary} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xl,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Self-service password reset is not yet enabled
            </Text>
          </View>

          <Text
            style={{
              marginTop: 10,
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSizes.base,
              lineHeight: 22,
            }}
          >
            The SMS backend currently supports email and password login without self-service
            password reset endpoints. To regain access or reset your credentials, please contact
            your salon manager or organization administrator.
          </Text>

          <View
            style={[
              styles.infoBox,
              {
                backgroundColor: theme.colors.infoSoft,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Info size={16} color={theme.colors.info} style={styles.infoIcon} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 18,
              }}
            >
              Staff invite credentials and password updates are managed securely by salon
              administrators until backend recovery APIs are published.
            </Text>
          </View>

          <SMSButton
            testID="forgot-password-back-button"
            title="Return to Sign In"
            variant="primary"
            fullWidth
            onPress={() => router.replace('/(auth)/login')}
          />
        </SMSCard>
      </View>
    </SMSScreen>
  );
}

export function VerifyOtpScreen() {
  const router = useRouter();
  const theme = useSmsTheme();

  return (
    <SMSScreen
      scrollable
      header={
        <SMSHeader
          title="Verification"
          subtitle="Two-Step & OTP Status"
          onBackPress={() => router.back()}
        />
      }
    >
      <View style={styles.container}>
        <SMSCard variant="elevated">
          <View style={styles.badgeRow}>
            <SMSBadge label="Not Active on Backend" variant="neutral" showDot />
          </View>

          <View style={styles.iconHeading}>
            <ShieldAlert size={24} color={theme.colors.primary} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xl,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              OTP verification is not currently required
            </Text>
          </View>

          <Text
            style={{
              marginTop: 10,
              marginBottom: 18,
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSizes.base,
              lineHeight: 22,
            }}
          >
            OTP challenge endpoints are not exposed in this release of the SMS backend API. Your
            email and password login signs you in directly.
          </Text>

          <SMSButton
            testID="verify-otp-back-button"
            title="Return to Sign In"
            variant="outline"
            fullWidth
            onPress={() => router.replace('/(auth)/login')}
          />
        </SMSCard>
      </View>
    </SMSScreen>
  );
}

export function UnauthorizedScreen() {
  const router = useRouter();
  const { logout } = useAuth();

  return (
    <SMSScreen header={<SMSHeader title="Access Restricted" />}>
      <SMSErrorState
        title="Unauthorized Access"
        errorCode="FORBIDDEN"
        message="Your account role or active branch scope does not permit access to this route."
        retryLabel="Sign Out"
        onRetry={() => {
          void logout().then(() => router.replace('/(auth)/login'));
        }}
      />
    </SMSScreen>
  );
}

export function NotFoundScreen() {
  const router = useRouter();

  return (
    <SMSScreen header={<SMSHeader title="Page Not Found" />}>
      <SMSEmptyState
        title="Route Not Found"
        description="The requested screen does not exist."
        actionLabel="Go Home"
        onAction={() => router.replace('/' as unknown as Href)}
      />
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 16,
  },
  badgeRow: {
    marginBottom: 14,
    alignItems: 'flex-start',
  },
  iconHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    marginTop: 14,
    marginBottom: 18,
  },
  infoIcon: {
    marginTop: 1,
  },
});
