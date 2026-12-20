import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Image } from 'expo-image';
import { Link, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, Lock, Mail } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useNetworkStatus } from '@/hooks';
import { FormField, SMSButton, SMSCheckbox, SMSScreen } from '@/components';
import landingImage from '../../../../assets/images/landingimage.png';
import { SmsLogo } from '../components/SmsLogo';
import { useLogin } from '../hooks/useLogin';

export function LoginScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const { isOffline } = useNetworkStatus();
  const {
    control,
    rememberEmail,
    setRememberEmail,
    serverError,
    clearServerError,
    isSubmitting,
    submit,
  } = useLogin();

  const headerHeight = Math.max(210, Math.min(280, Math.round(screenHeight * 0.31)));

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
        {/* Deep purple silk curved hero header with gold SMS emblem */}
        <View
          style={[
            styles.heroContainer,
            {
              height: headerHeight + insets.top * 0.4,
              paddingTop: insets.top + 16,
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
                  ? 'rgba(24, 6, 48, 0.45)'
                  : 'rgba(59, 7, 100, 0.25)',
              },
            ]}
          />

          <Animated.View entering={FadeInUp.duration(360)} style={styles.logoCenter}>
            <SmsLogo size="md" variant="hero" />
          </Animated.View>

          {/* Convex curved white/background dome matching reference design */}
          <Svg
            width="100%"
            height={52}
            viewBox="0 0 400 52"
            preserveAspectRatio="none"
            style={styles.domeCurve}
          >
            <Path
              d="M0 52 Q200 -24 400 52 L400 52 L0 52 Z"
              fill={theme.colors.background}
            />
          </Svg>
        </View>

        <Animated.View
          entering={FadeInDown.delay(60).duration(360)}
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
              Welcome Back
            </Text>
            <Text
              style={{
                marginTop: 6,
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.base,
                textAlign: 'center',
              }}
            >
              Sign in to your account
            </Text>
          </View>

          {serverError ? (
            <View
              testID="login-server-error"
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
            <FormField
              control={control}
              name="email"
              placeholder="Email address"
              accessibilityLabel="Email Address"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              clearable
              editable={!isSubmitting}
              testID="login-email-input"
              inputContainerStyle={[
                styles.roundedInput,
                {
                  backgroundColor: theme.isDark ? theme.colors.surface : '#FFFFFF',
                  borderColor: theme.colors.border,
                },
              ]}
              leftIcon={<Mail size={18} color={theme.colors.textMuted} />}
              onFocus={clearServerError}
            />

            <FormField
              control={control}
              name="password"
              placeholder="Password"
              accessibilityLabel="Password"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              editable={!isSubmitting}
              testID="login-password-input"
              inputContainerStyle={[
                styles.roundedInput,
                {
                  backgroundColor: theme.isDark ? theme.colors.surface : '#FFFFFF',
                  borderColor: theme.colors.border,
                },
              ]}
              leftIcon={<Lock size={18} color={theme.colors.textMuted} />}
              onFocus={clearServerError}
              onSubmitEditing={() => {
                void submit();
              }}
            />
          </View>

          <View style={styles.optionsRow}>
            <View style={styles.rememberWrap}>
              <SMSCheckbox
                testID="login-remember-checkbox"
                checked={rememberEmail}
                onChange={setRememberEmail}
                label="Remember email"
                disabled={isSubmitting}
              />
            </View>

            <Link href="/(auth)/forgot-password" asChild>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Forgot password help"
                hitSlop={8}
                disabled={isSubmitting}
              >
                <Text
                  style={{
                    color: theme.colors.primary,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.semibold,
                  }}
                >
                  Need help?
                </Text>
              </Pressable>
            </Link>
          </View>

          <SMSButton
            testID="login-submit-button"
            title={isSubmitting ? 'Signing In...' : 'Login'}
            onPress={() => {
              void submit();
            }}
            loading={isSubmitting}
            disabled={isSubmitting}
            fullWidth
            size="lg"
            style={styles.loginButton}
          />

          <View style={styles.registerFooter}>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.md,
              }}
            >
              Don&apos;t have an account?
            </Text>
            <Pressable
              testID="go-to-register-button"
              accessibilityRole="button"
              accessibilityLabel="Register"
              hitSlop={8}
              disabled={isSubmitting}
              onPress={() => router.push('/(auth)/register')}
            >
              <Text
                style={{
                  color: theme.colors.primary,
                  fontSize: theme.typography.fontSizes.md,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Register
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
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    paddingBottom: 38,
  },
  heroTint: {
    ...StyleSheet.absoluteFill,
  },
  logoCenter: {
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingHorizontal: 24,
    paddingTop: 4,
    paddingBottom: 24,
  },
  titleBlock: {
    alignItems: 'center',
    marginBottom: 24,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    padding: 12,
    marginBottom: 16,
    gap: 10,
  },
  errorIcon: {
    marginTop: 1,
  },
  fieldsGap: {
    gap: 14,
  },
  roundedInput: {
    borderRadius: 14,
    minHeight: 52,
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 20,
    gap: 12,
  },
  rememberWrap: {
    flex: 1,
  },
  loginButton: {
    borderRadius: 14,
    minHeight: 52,
  },
  registerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 28,
  },
});
