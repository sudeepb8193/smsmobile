import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useNetworkStatus } from '@/hooks';
import {
  FormField,
  SMSBadge,
  SMSCard,
  SMSButton,
  SMSCheckbox,
  SMSErrorState,
  SMSScreen,
  SMSSkeleton,
  SMSSwitch,
  SelectField,
} from '@/components';
import landingImage from '../../../../assets/images/landingimage.png';
import { SmsLogo } from '../components/SmsLogo';
import { useRegister } from '../hooks/useRegister';

const COUNTRY_CODE_OPTIONS = [
  { label: '+1 (US / Canada)', value: '+1' },
  { label: '+91 (India)', value: '+91' },
  { label: '+44 (UK)', value: '+44' },
  { label: '+61 (Australia)', value: '+61' },
  { label: '+971 (UAE)', value: '+971' },
] as const;

function getPasswordStrength(password: string): { score: number; label: string } {
  if (!password) return { score: 0, label: 'Minimum 8 characters' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak' };
  if (score === 2) return { score: 2, label: 'Fair' };
  if (score === 3) return { score: 3, label: 'Good' };
  return { score: 4, label: 'Strong' };
}

export function RegisterScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const insets = useSafeAreaInsets();
  const { isOffline } = useNetworkStatus();

  const {
    control,
    watch,
    setValue,
    errors,
    organizations,
    organizationsLoading,
    organizationsError,
    refetchOrganizations,
    serverError,
    clearServerError,
    isSubmitting,
    submit,
  } = useRegister();

  const passwordValue = watch('password') ?? '';
  const agreeToTerms = watch('agreeToTerms');
  const marketingOptIn = watch('marketingOptIn');
  const selectedOrgId = watch('organizationId');
  const selectedCountryCode = watch('phoneCountryCode') || '+1';

  const strength = useMemo(() => getPasswordStrength(passwordValue), [passwordValue]);
  const strengthColor =
    strength.score <= 1
      ? theme.colors.danger
      : strength.score === 2
        ? theme.colors.warning
        : strength.score === 3
          ? theme.colors.info
          : theme.colors.success;

  const organizationOptions = useMemo(
    () =>
      organizations.map((org) => ({
        label: org.name,
        value: org.id,
        description: org.slug ? `@${org.slug}` : undefined,
      })),
    [organizations],
  );

  return (
    <SMSScreen
      scrollable
      keyboardAware
      padded={false}
      safeTop={false}
      isOffline={isOffline}
      contentStyle={styles.scrollContent}
    >
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        {/* Matching deep purple silk curved header */}
        <View
          style={[
            styles.heroContainer,
            {
              paddingTop: insets.top + 10,
              backgroundColor: theme.colors.primaryScale[950],
            },
          ]}
        >
          <Image
            source={landingImage}
            contentFit="cover"
            contentPosition="top"
            style={StyleSheet.absoluteFill}
            accessibilityIgnoresInvertColors
          />
          <View
            style={[
              styles.heroTint,
              {
                backgroundColor: theme.isDark
                  ? 'rgba(24, 6, 48, 0.48)'
                  : 'rgba(59, 7, 100, 0.28)',
              },
            ]}
          />

          <View style={styles.headerNavRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={10}
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <ArrowLeft size={20} color="#FFFFFF" />
            </Pressable>
            <SMSBadge label="Customer Account" variant="gold" />
            <View style={styles.backPlaceholder} />
          </View>

          <View style={styles.logoWrap}>
            <SmsLogo size="sm" variant="hero" />
          </View>

          <Svg
            width="100%"
            height={42}
            viewBox="0 0 400 42"
            preserveAspectRatio="none"
            style={styles.domeCurve}
          >
            <Path
              d="M0 42 Q200 -20 400 42 L400 42 L0 42 Z"
              fill={theme.colors.background}
            />
          </Svg>
        </View>

        <Animated.View
          entering={FadeInDown.duration(320)}
          style={[styles.formBody, { backgroundColor: theme.colors.background }]}
        >
          <View style={styles.titleBlock}>
            <Text
              accessibilityRole="header"
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes['2xl'],
                fontWeight: theme.typography.fontWeights.bold,
                textAlign: 'center',
              }}
            >
              Create Account
            </Text>
            <Text
              style={{
                marginTop: 4,
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.sm,
                textAlign: 'center',
              }}
            >
              Register as a salon customer to book services and rewards
            </Text>
          </View>

          <SMSCard
            variant="accent"
            style={{
              backgroundColor: theme.isDark ? theme.colors.surface : theme.colors.primarySoft,
            }}
          >
            <View style={styles.securityNote}>
              <ShieldCheck size={16} color={theme.colors.primary} />
              <Text
                style={{
                  flex: 1,
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  lineHeight: 17,
                }}
              >
                Public sign-up creates a Customer profile only. Staff accounts are provisioned by
                your salon administrator.
              </Text>
            </View>
          </SMSCard>

          {serverError ? (
            <View
              testID="register-server-error"
              accessibilityRole="alert"
              style={[
                styles.errorBanner,
                {
                  backgroundColor: theme.colors.dangerSoft,
                  borderColor: theme.colors.danger,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <AlertCircle size={18} color={theme.colors.danger} style={styles.errorIcon} />
              <Text
                style={{
                  flex: 1,
                  color: theme.colors.danger,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.medium,
                  lineHeight: 19,
                }}
              >
                {serverError}
              </Text>
            </View>
          ) : null}

          <View style={styles.fieldsGap}>
            {organizationsLoading ? (
              <View style={styles.skeletonWrap}>
                <SMSSkeleton width="42%" height={14} borderRadius={6} />
                <SMSSkeleton width="100%" height={48} borderRadius={12} />
              </View>
            ) : organizationsError ? (
              <SMSErrorState
                title="Could not load salons"
                message={organizationsError}
                retryLabel="Reload Salons"
                onRetry={() => {
                  void refetchOrganizations();
                }}
              />
            ) : organizations.length > 1 ? (
              <SelectField
                testID="register-organization-select"
                label="Salon Organization"
                required
                placeholder="Select your salon"
                options={organizationOptions}
                value={selectedOrgId || null}
                onChange={(orgId) => {
                  clearServerError();
                  setValue('organizationId', orgId, { shouldValidate: true });
                }}
                searchable={organizations.length > 5}
                error={errors.organizationId?.message}
                disabled={isSubmitting}
              />
            ) : organizations.length === 1 && organizations[0] ? (
              <View
                style={[
                  styles.singleOrgBadge,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <CheckCircle2 size={16} color={theme.colors.success} />
                <Text
                  style={{
                    flex: 1,
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.medium,
                  }}
                >
                  Joining: {organizations[0].name}
                </Text>
              </View>
            ) : null}

            <FormField
              control={control}
              name="fullName"
              label="Full Name"
              required
              placeholder="Sarah Jenkins"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              editable={!isSubmitting}
              testID="register-fullname-input"
              leftIcon={<User size={18} color={theme.colors.textMuted} />}
              onFocus={clearServerError}
            />

            <FormField
              control={control}
              name="email"
              label="Email Address"
              required
              placeholder="sarah@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              editable={!isSubmitting}
              testID="register-email-input"
              leftIcon={<Mail size={18} color={theme.colors.textMuted} />}
              onFocus={clearServerError}
            />

            <View style={styles.phoneRow}>
              <View style={styles.countryCodeCol}>
                <SelectField
                  testID="register-country-code-select"
                  label="Code"
                  options={COUNTRY_CODE_OPTIONS}
                  value={selectedCountryCode}
                  onChange={(code) =>
                    setValue('phoneCountryCode', code, { shouldValidate: true })
                  }
                  disabled={isSubmitting}
                />
              </View>
              <View style={styles.phoneNumberCol}>
                <FormField
                  control={control}
                  name="phoneNumber"
                  label="Phone Number"
                  placeholder="5551234567"
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  textContentType="telephoneNumber"
                  returnKeyType="next"
                  editable={!isSubmitting}
                  testID="register-phone-input"
                  leftIcon={<Phone size={17} color={theme.colors.textMuted} />}
                  onFocus={clearServerError}
                />
              </View>
            </View>

            <View>
              <FormField
                control={control}
                name="password"
                label="Password"
                required
                placeholder="At least 8 characters"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="next"
                editable={!isSubmitting}
                testID="register-password-input"
                leftIcon={<Lock size={18} color={theme.colors.textMuted} />}
                onFocus={clearServerError}
              />

              <View style={styles.strengthWrap}>
                <View style={styles.strengthBars}>
                  {[1, 2, 3, 4].map((step) => (
                    <View
                      key={step}
                      style={[
                        styles.strengthBar,
                        {
                          backgroundColor:
                            strength.score >= step
                              ? strengthColor
                              : theme.colors.borderSubtle,
                        },
                      ]}
                    />
                  ))}
                </View>
                <Text
                  style={{
                    color: passwordValue ? strengthColor : theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.medium,
                  }}
                >
                  {strength.label}
                </Text>
              </View>
            </View>

            <FormField
              control={control}
              name="confirmPassword"
              label="Confirm Password"
              required
              placeholder="Re-enter your password"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="newPassword"
              returnKeyType="done"
              editable={!isSubmitting}
              testID="register-confirm-password-input"
              leftIcon={<Lock size={18} color={theme.colors.textMuted} />}
              onFocus={clearServerError}
            />

            <View
              style={[
                styles.preferencesBox,
                {
                  borderColor: theme.colors.borderSubtle,
                  backgroundColor: theme.colors.surface,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <SMSSwitch
                testID="register-marketing-switch"
                value={Boolean(marketingOptIn)}
                onValueChange={(next) => setValue('marketingOptIn', next)}
                label="Offers & appointment perks"
                description="Receive occasional salon promotions and seasonal packages."
                disabled={isSubmitting}
              />
            </View>

            <SMSCheckbox
              testID="register-terms-checkbox"
              checked={Boolean(agreeToTerms)}
              onChange={(checked) =>
                setValue('agreeToTerms', checked, { shouldValidate: true })
              }
              label="I accept the salon Terms of Service and Privacy Policy"
              error={errors.agreeToTerms?.message}
              disabled={isSubmitting}
            />

            <SMSButton
              testID="register-submit-button"
              title={isSubmitting ? 'Creating Account...' : 'Register'}
              onPress={() => {
                void submit();
              }}
              loading={isSubmitting}
              disabled={isSubmitting || organizationsLoading || Boolean(organizationsError)}
              fullWidth
              size="lg"
              style={styles.submitButton}
            />
          </View>

          <View style={styles.footerRow}>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.md,
              }}
            >
              Already have an account?
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.replace('/(auth)/login')}
              hitSlop={8}
              disabled={isSubmitting}
            >
              <Text
                style={{
                  color: theme.colors.primary,
                  fontSize: theme.typography.fontSizes.md,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Login
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
  },
  heroContainer: {
    position: 'relative',
    overflow: 'hidden',
    paddingBottom: 42,
  },
  heroTint: {
    ...StyleSheet.absoluteFill,
  },
  headerNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 2,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPlaceholder: {
    width: 38,
  },
  logoWrap: {
    alignItems: 'center',
    marginTop: 6,
    zIndex: 1,
  },
  domeCurve: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
  },
  formBody: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 14,
  },
  titleBlock: {
    alignItems: 'center',
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  errorIcon: {
    marginTop: 1,
  },
  fieldsGap: {
    gap: 14,
  },
  skeletonWrap: {
    gap: 8,
  },
  singleOrgBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  phoneRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  countryCodeCol: {
    width: 118,
  },
  phoneNumberCol: {
    flex: 1,
  },
  strengthWrap: {
    marginTop: 8,
    gap: 4,
  },
  strengthBars: {
    flexDirection: 'row',
    gap: 6,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 999,
  },
  preferencesBox: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  submitButton: {
    borderRadius: 14,
    minHeight: 52,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
});
