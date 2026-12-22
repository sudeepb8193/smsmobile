import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Calendar,
  CheckCircle2,
  History,
  KeyRound,
  Package,
  ShieldCheck,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { normalizeApiError } from '@/lib/api/errors';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard, SMSInput } from '@/components/ui';
import { ExcludeSuperAdminPackageGate } from '../components/ExcludeSuperAdminPackageGate';
import { servicePackagesApi } from '../api/servicePackages.api';
import {
  DEFAULT_PACKAGE_PAGE_LIMIT,
  useInfiniteMyPortalPackagesQuery,
  useMyPortalPurchaseDetailQuery,
} from '../hooks/useServicePackages';
import type { CustomerLinkInitiateResponse } from '../types';
import {
  formatCurrency,
  getPurchaseStatusMeta,
  sanitizeIntegerInput,
} from '../utils/packageValidation';

export function CustomerPackagePortalScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { showToast } = useToast();

  const portalQuery = useInfiniteMyPortalPackagesQuery({
    limit: DEFAULT_PACKAGE_PAGE_LIMIT,
  });

  const [identifierType, setIdentifierType] = useState<'email' | 'phone'>(
    'email',
  );
  const [identifierValue, setIdentifierValue] = useState('');
  const [challenge, setChallenge] =
    useState<CustomerLinkInitiateResponse | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [linkBusy, setLinkBusy] = useState(false);

  const [selectedPurchaseId, setSelectedPurchaseId] = useState<string | null>(
    null,
  );
  const detailQuery = useMyPortalPurchaseDetailQuery(
    selectedPurchaseId ?? undefined,
  );

  const firstPage = portalQuery.data?.pages?.[0];
  const isLinked = Boolean(firstPage?.linked);
  const purchases = useMemo(
    () => portalQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [portalQuery.data?.pages],
  );

  const handleInitiateLink = async () => {
    if (!identifierValue.trim()) return;
    setLinkBusy(true);
    try {
      const res = await servicePackagesApi.initiateCustomerLink(
        identifierType === 'email'
          ? { email: identifierValue.trim() }
          : { phoneNumber: identifierValue.trim() },
      );
      setChallenge(res);
      showToast({
        message: `Verification code sent (${res.maskedDestination})`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        message:
          normalizeApiError(err).message || 'Unable to start verification',
        variant: 'error',
      });
    } finally {
      setLinkBusy(false);
    }
  };

  const handleVerifyLink = async () => {
    if (!challenge?.challengeId || !otpInput.trim()) return;
    setLinkBusy(true);
    try {
      await servicePackagesApi.verifyCustomerLink({
        challengeId: challenge.challengeId,
        otpOrToken: otpInput.trim(),
      });
      showToast({
        message: 'Your salon profile has been securely verified and linked',
        variant: 'success',
      });
      setChallenge(null);
      setOtpInput('');
      void portalQuery.refetch();
    } catch (err) {
      showToast({
        message: normalizeApiError(err).message || 'Verification failed',
        variant: 'error',
      });
    } finally {
      setLinkBusy(false);
    }
  };

  return (
    <ExcludeSuperAdminPackageGate
      title="My Service Packages"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [OFFICIAL_ROLE_SLUGS.CUSTOMER],
        requiredPermission: 'service_packages.customer_view',
      }}
    >
      <SMSScreen
        scrollable
        keyboardAware
        header={
          <AppHeader
            testID="customer-packages-header"
            title="My Service Packages"
            subtitle="Credits, expiry & redemption history"
            onBackPress={() => router.back()}
          />
        }
      >
        {portalQuery.isLoading ? (
          <SMSLoading label="Loading your packages..." />
        ) : portalQuery.isError ? (
          <SMSErrorState
            message={
              normalizeApiError(portalQuery.error).message ||
              'Unable to load your package portal.'
            }
            retryLabel="Retry"
            onRetry={() => void portalQuery.refetch()}
          />
        ) : !isLinked ? (
          <SMSCard
            testID="portal-link-profile-card"
            variant="elevated"
            style={styles.card}
          >
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Link & Verify Your Salon Profile
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 17,
              }}
            >
              Verify ownership with a one-time code before viewing purchased salon packages.
            </Text>

            <View
              style={[
                styles.shieldBox,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              <ShieldCheck size={18} color={theme.colors.primary} />
              <Text
                style={{
                  flex: 1,
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                Your account will only display purchases belonging to your verified profile.
              </Text>
            </View>

            {!challenge ? (
              <View style={styles.form}>
                <View style={styles.rowBtns}>
                  <SMSButton
                    testID="portal-verify-email-tab"
                    title="Verify via Email"
                    size="sm"
                    variant={
                      identifierType === 'email' ? 'primary' : 'outline'
                    }
                    onPress={() => setIdentifierType('email')}
                    style={styles.flex1}
                  />
                  <SMSButton
                    testID="portal-verify-phone-tab"
                    title="Verify via Phone"
                    size="sm"
                    variant={
                      identifierType === 'phone' ? 'primary' : 'outline'
                    }
                    onPress={() => setIdentifierType('phone')}
                    style={styles.flex1}
                  />
                </View>

                <SMSInput
                  testID="portal-identifier-input"
                  label={
                    identifierType === 'email'
                      ? 'Customer Email'
                      : 'Customer Phone Number'
                  }
                  required
                  keyboardType={
                    identifierType === 'email' ? 'email-address' : 'phone-pad'
                  }
                  autoCapitalize="none"
                  maxLength={identifierType === 'email' ? 255 : 20}
                  value={identifierValue}
                  onChangeText={setIdentifierValue}
                  placeholder={
                    identifierType === 'email'
                      ? 'Enter your salon customer email...'
                      : 'Enter your salon customer phone number...'
                  }
                />

                <SMSButton
                  testID="portal-send-otp-btn"
                  title="Send Verification Code"
                  variant="primary"
                  loading={linkBusy}
                  onPress={() => void handleInitiateLink()}
                />
              </View>
            ) : (
              <View style={styles.form}>
                <View
                  style={[
                    styles.otpBanner,
                    {
                      backgroundColor: theme.colors.primarySoft,
                      borderColor: theme.colors.primaryBorder,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.xs,
                    }}
                  >
                    Enter the 6-digit code sent to{' '}
                    <Text style={{ fontWeight: '700' }}>
                      {challenge.maskedDestination}
                    </Text>
                    .
                  </Text>
                  {challenge.devOtp ? (
                    <Text
                      style={{
                        color: theme.colors.primary,
                        fontSize: 11,
                        fontFamily: 'monospace',
                        marginTop: 4,
                      }}
                    >
                      Test OTP: {challenge.devOtp}
                    </Text>
                  ) : null}
                </View>

                <SMSInput
                  testID="portal-otp-input"
                  label="Verification Code"
                  required
                  keyboardType="number-pad"
                  maxLength={6}
                  leftIcon={<KeyRound size={15} color={theme.colors.primary} />}
                  value={otpInput}
                  onChangeText={(raw) =>
                    setOtpInput(sanitizeIntegerInput(raw))
                  }
                  placeholder="6-digit OTP code"
                />

                <View style={styles.rowBtns}>
                  <SMSButton
                    title="Back"
                    variant="outline"
                    onPress={() => setChallenge(null)}
                    style={styles.flex1}
                  />
                  <SMSButton
                    testID="portal-verify-otp-btn"
                    title="Verify & Link"
                    variant="primary"
                    loading={linkBusy}
                    onPress={() => void handleVerifyLink()}
                    style={styles.flex1}
                  />
                </View>
              </View>
            )}
          </SMSCard>
        ) : (
          <View style={styles.list}>
            <View
              testID="portal-verified-banner"
              style={[
                styles.verifiedBanner,
                {
                  backgroundColor: theme.colors.successSoft,
                  borderColor: theme.colors.success,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              <CheckCircle2 size={16} color={theme.colors.success} />
              <Text
                style={{
                  color: theme.colors.success,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: '600',
                }}
              >
                Verified Profile: {firstPage?.customer?.fullName}
              </Text>
            </View>

            {purchases.length === 0 ? (
              <SMSEmptyState
                icon={<Package size={28} color={theme.colors.textMuted} />}
                title="No purchased packages yet"
                description="Ask at any salon reception desk to enroll in a treatment package."
              />
            ) : (
              <>
                {purchases.map((p) => {
                  const selected = selectedPurchaseId === p.id;
                  const statusMeta = getPurchaseStatusMeta(p.status);
                  return (
                    <SMSCard
                      key={p.id}
                      testID={`portal-purchase-card-${p.id}`}
                      variant="elevated"
                      style={[
                        styles.card,
                        selected
                          ? { borderColor: theme.colors.primary }
                          : undefined,
                      ]}
                    >
                      <View style={styles.rowBetween}>
                        <View style={styles.flex1}>
                          <Text
                            style={{
                              color: theme.colors.textPrimary,
                              fontSize: theme.typography.fontSizes.md,
                              fontWeight: theme.typography.fontWeights.bold,
                            }}
                          >
                            {p.packageName}
                          </Text>
                          <Text
                            style={{
                              color: theme.colors.textMuted,
                              fontSize: 11,
                              marginTop: 2,
                            }}
                          >
                            {p.branch?.name} • Paid{' '}
                            {formatCurrency(p.pricePaidAmount)}
                          </Text>
                        </View>
                        <SMSBadge
                          label={statusMeta.label}
                          variant={statusMeta.variant}
                          size="sm"
                        />
                      </View>

                      <View style={styles.validRow}>
                        <Calendar size={13} color={theme.colors.primary} />
                        <Text
                          style={{
                            color: theme.colors.textSecondary,
                            fontSize: theme.typography.fontSizes.xs,
                          }}
                        >
                          Valid {p.purchaseDate} → {p.expiryDate}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.itemsBox,
                          { borderTopColor: theme.colors.borderSubtle },
                        ]}
                      >
                        {(p.items ?? []).map((item) => (
                          <View
                            key={item.id ?? item.serviceId}
                            style={styles.rowBetween}
                          >
                            <Text
                              style={{
                                color: theme.colors.textPrimary,
                                fontSize: theme.typography.fontSizes.xs,
                                fontWeight: '600',
                              }}
                            >
                              {item.serviceName}
                            </Text>
                            <Text
                              style={{
                                color: theme.colors.primary,
                                fontSize: theme.typography.fontSizes.xs,
                                fontWeight: '700',
                              }}
                            >
                              {item.quantityRemaining !== null
                                ? `${item.quantityRemaining} of ${item.quantityIncluded} left`
                                : `Unlimited (${item.quantityUsed} used)`}
                            </Text>
                          </View>
                        ))}
                      </View>

                      <SMSButton
                        testID={`portal-toggle-history-${p.id}`}
                        title={
                          selected
                            ? 'Hide Usage History'
                            : 'View Usage History'
                        }
                        variant="outline"
                        size="sm"
                        leftIcon={<History size={13} color={theme.colors.primary} />}
                        onPress={() =>
                          setSelectedPurchaseId(selected ? null : p.id)
                        }
                      />

                      {selected ? (
                        <View
                          style={[
                            styles.historyList,
                            { borderTopColor: theme.colors.borderSubtle },
                          ]}
                        >
                          {detailQuery.isLoading ? (
                            <SMSLoading label="Loading history..." />
                          ) : (detailQuery.data?.usageLogs ?? []).length ===
                            0 ? (
                            <Text
                              style={{
                                color: theme.colors.textMuted,
                                fontSize: 11,
                              }}
                            >
                              No redemptions recorded yet.
                            </Text>
                          ) : (
                            detailQuery.data!.usageLogs.map((u) => (
                              <View
                                key={u.id}
                                style={[
                                  styles.historyItem,
                                  {
                                    backgroundColor: theme.colors.background,
                                    borderColor: theme.colors.border,
                                    borderRadius: theme.radius.md,
                                  },
                                ]}
                              >
                                <View style={styles.flex1}>
                                  <Text
                                    style={{
                                      color: theme.colors.textPrimary,
                                      fontSize: 11,
                                      fontWeight: '700',
                                    }}
                                  >
                                    {u.serviceName} × {u.quantityUsed}
                                  </Text>
                                  <Text
                                    style={{
                                      color: theme.colors.textMuted,
                                      fontSize: 10,
                                    }}
                                  >
                                    {u.branch?.name} •{' '}
                                    {new Date(u.usedAt).toLocaleString()}
                                  </Text>
                                </View>
                                {u.isReversed ? (
                                  <SMSBadge
                                    label="Reversed"
                                    variant="warning"
                                    size="sm"
                                  />
                                ) : null}
                              </View>
                            ))
                          )}
                        </View>
                      ) : null}
                    </SMSCard>
                  );
                })}

                {portalQuery.hasNextPage ? (
                  <SMSButton
                    title="Load More Packages"
                    variant="outline"
                    loading={portalQuery.isFetchingNextPage}
                    onPress={() => void portalQuery.fetchNextPage()}
                  />
                ) : null}
              </>
            )}
          </View>
        )}
      </SMSScreen>
    </ExcludeSuperAdminPackageGate>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  shieldBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderWidth: 1,
  },
  form: { gap: 12 },
  rowBtns: { flexDirection: 'row', gap: 10 },
  flex1: { flex: 1 },
  otpBanner: { padding: 12, borderWidth: 1 },
  list: { gap: 12 },
  verifiedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  validRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemsBox: { paddingTop: 10, borderTopWidth: 1, gap: 6 },
  historyList: { paddingTop: 10, borderTopWidth: 1, gap: 8 },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderWidth: 1,
  },
});
