import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Building,
  CheckCircle2,
  Clock,
  Lock,
  Sparkles,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSButton, SMSCard, SMSInput } from '@/components/ui';
import { SMSLoading } from '@/components/feedback';
import { useAcceptInvite } from '../hooks/useUser';

export interface AcceptInviteScreenProps {
  token?: string | null;
}

export function AcceptInviteScreen({ token }: AcceptInviteScreenProps) {
  const router = useRouter();
  const theme = useSmsTheme();

  const {
    verifying,
    tokenStatus,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    rules,
    isPasswordValid,
    submitting,
    activated,
    errorMsg,
    submitActivation,
  } = useAcceptInvite(token);

  const checklistItems = [
    { key: 'length', met: rules.length, label: '8+ characters' },
    { key: 'upper', met: rules.upper, label: 'Uppercase letter' },
    { key: 'lower', met: rules.lower, label: 'Lowercase letter' },
    { key: 'number', met: rules.number, label: 'Number (0-9)' },
    { key: 'special', met: rules.special, label: 'Special symbol' },
    { key: 'match', met: rules.match, label: 'Passwords match' },
  ] as const;

  return (
    <SMSScreen
      scrollable
      keyboardAware
      header={
        <AppHeader
          testID="accept-invite-header"
          title="Accept Invitation"
          subtitle="SalonFlow Pro Onboarding"
          onBackPress={() => router.replace('/(auth)/login')}
        />
      }
    >
      {verifying ? (
        <SMSLoading label="Verifying invitation security token..." />
      ) : !tokenStatus?.valid ? (
        <SMSCard testID="invite-invalid-card" style={styles.card}>
          <View
            style={[
              styles.bannerBox,
              {
                backgroundColor: theme.colors.goldSoft,
                borderColor: theme.colors.gold,
              },
            ]}
          >
            <Clock size={18} color={theme.colors.goldText} />
            <View style={styles.bannerTextWrap}>
              <Text
                style={{
                  color: theme.colors.goldText,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {tokenStatus?.expired ? 'Invitation Expired' : 'Invalid Invitation'}
              </Text>
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  marginTop: 4,
                }}
              >
                {tokenStatus?.message || 'This invitation link cannot be verified.'}
              </Text>
            </View>
          </View>

          <SMSButton
            title="Back to Login"
            variant="outline"
            onPress={() => router.replace('/(auth)/login')}
            fullWidth
          />
        </SMSCard>
      ) : activated ? (
        <SMSCard testID="invite-activated-card" style={styles.card}>
          <View style={styles.centerBox}>
            <CheckCircle2 size={44} color={theme.colors.success} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.lg,
                fontWeight: theme.typography.fontWeights.bold,
                marginTop: 10,
              }}
            >
              Account Activated!
            </Text>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                textAlign: 'center',
                marginTop: 4,
              }}
            >
              Your password has been established. You can now sign in to your salon workspace.
            </Text>
          </View>

          <SMSButton
            testID="accept-invite-proceed-login-btn"
            title="Proceed to Login"
            variant="primary"
            rightIcon={<ArrowRight size={15} color={theme.colors.onPrimary} />}
            onPress={() => router.replace('/(auth)/login')}
            fullWidth
          />
        </SMSCard>
      ) : (
        <SMSCard style={styles.card}>
          <View
            style={[
              styles.bannerBox,
              {
                backgroundColor: theme.colors.input,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Building size={18} color={theme.colors.primary} />
            <View style={styles.bannerTextWrap}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {tokenStatus.user?.organization?.name || 'Salon Workspace'}
              </Text>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                Welcome, {tokenStatus.user?.displayName} (
                {tokenStatus.user?.email || tokenStatus.user?.phoneNumber})
              </Text>
            </View>
          </View>

          <SMSInput
            testID="accept-invite-password"
            label="Create Password"
            required
            secureTextEntry
            leftIcon={<Lock size={15} color={theme.colors.textMuted} />}
            placeholder="Enter strong password"
            value={password}
            onChangeText={setPassword}
          />

          <SMSInput
            testID="accept-invite-confirm-password"
            label="Confirm Password"
            required
            secureTextEntry
            leftIcon={<Lock size={15} color={theme.colors.textMuted} />}
            placeholder="Re-enter password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />

          <View
            style={[
              styles.rulesCard,
              {
                backgroundColor: theme.colors.input,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <View style={styles.rulesTitleRow}>
              <Sparkles size={13} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Password Requirements
              </Text>
            </View>
            <View style={styles.rulesGrid}>
              {checklistItems.map((rule) => (
                <View key={rule.key} style={styles.ruleItem}>
                  <CheckCircle2
                    size={13}
                    color={rule.met ? theme.colors.success : theme.colors.textMuted}
                  />
                  <Text
                    style={{
                      color: rule.met ? theme.colors.success : theme.colors.textMuted,
                      fontSize: 11,
                      fontWeight: rule.met
                        ? theme.typography.fontWeights.bold
                        : theme.typography.fontWeights.regular,
                    }}
                  >
                    {rule.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {errorMsg ? (
            <Text style={{ color: theme.colors.danger, fontSize: theme.typography.fontSizes.xs }}>
              {errorMsg}
            </Text>
          ) : null}

          <SMSButton
            testID="accept-invite-submit-btn"
            title="Set Password & Activate Account"
            variant="primary"
            loading={submitting}
            disabled={!isPasswordValid}
            onPress={() => void submitActivation()}
            fullWidth
          />
        </SMSCard>
      )}
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
  },
  bannerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  bannerTextWrap: {
    flex: 1,
  },
  centerBox: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  rulesCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  rulesTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rulesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ruleItem: {
    minWidth: '46%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
});
