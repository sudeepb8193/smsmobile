import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { MapPin, Search } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useNetworkStatus } from '@/hooks';
import { BottomActionBar, SelectField, SMSErrorState, SMSLoading, SMSScreen } from '@/components';
import { SMSButton, SMSCard, SMSInput, SMSSwitch } from '@/components/ui';
import { onboardingApi } from '../api/onboarding.api';
import { CountrySelector, OnboardingFormField, OnboardingHeader } from '../components';
import { useOnboarding, useOnboardingProgress } from '../hooks';
import { addressStepSchema, type AddressStepValues } from '../schemas';
import { useOnboardingDraftStore } from '../store/onboardingDraftStore';
import type { AddressSuggestion } from '../types';
import { getCountryConfig } from '../utils/constants';

export function AddressScreen() {
  const theme = useSmsTheme();
  const { isOffline } = useNetworkStatus();
  const { goToStep, goBackStep } = useOnboardingProgress(3);
  const {
    isLoading,
    isError,
    loadError,
    refetch,
    isSaving,
    draft,
    hasUnsavedChanges,
    saveDraftToServer,
  } = useOnboarding();

  const updateAddresses = useOnboardingDraftStore((s) => s.updateAddresses);
  const regInitial = draft.addresses.find((a) => a.addressType === 'registered') ?? draft.addresses[0]!;
  const billInitial = draft.addresses.find((a) => a.addressType === 'billing') ?? draft.addresses[1]!;

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [searchingAddress, setSearchingAddress] = useState(false);

  const {
    control,
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<AddressStepValues>({
    resolver: zodResolver(addressStepSchema),
    defaultValues: {
      registered: regInitial,
      billing: billInitial,
    },
  });

  useEffect(() => {
    if (draft.organizationId) {
      const reg = draft.addresses.find((a) => a.addressType === 'registered') ?? draft.addresses[0]!;
      const bill = draft.addresses.find((a) => a.addressType === 'billing') ?? draft.addresses[1]!;
      reset({ registered: reg, billing: bill });
    }
  }, [draft.organizationId, draft.addresses, reset]);

  const registeredCountry = watch('registered.country');
  const billingCountry = watch('billing.country');
  const sameAsRegistered = watch('billing.sameAsRegistered');
  const regCountryCfg = getCountryConfig(registeredCountry);
  const billCountryCfg = getCountryConfig(billingCountry);

  const syncFormToStore = (values: AddressStepValues) => {
    const reg = { ...values.registered, addressType: 'registered' as const, sameAsRegistered: false };
    const bill = values.billing.sameAsRegistered
      ? { ...reg, addressType: 'billing' as const, sameAsRegistered: true }
      : { ...values.billing, addressType: 'billing' as const, sameAsRegistered: false };
    updateAddresses([reg, bill]);
  };

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      return undefined;
    }
    const timer = setTimeout(() => {
      setSearchingAddress(true);
      onboardingApi
        .fetchAddressSuggestions(trimmed, registeredCountry || 'India', `mob-${Date.now()}`)
        .then((res) => setSuggestions(res.suggestions ?? []))
        .catch(() => setSuggestions([]))
        .finally(() => setSearchingAddress(false));
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery, registeredCountry]);

  const handleSelectSuggestion = async (suggestion: AddressSuggestion) => {
    try {
      const details = await onboardingApi.fetchAddressDetails(
        suggestion.placeId,
        `mob-${Date.now()}`,
      );
      setValue('registered.addressLine1', details.addressLine1 ?? '', { shouldValidate: true });
      setValue('registered.addressLine2', details.addressLine2 ?? '');
      setValue('registered.city', details.city ?? '', { shouldValidate: true });
      setValue('registered.state', details.state ?? '', { shouldValidate: true });
      setValue('registered.postalCode', details.postalCode ?? '', { shouldValidate: true });
      if (details.country) {
        setValue('registered.country', details.country, { shouldValidate: true });
      }
      setValue('registered.latitude', details.latitude ?? null);
      setValue('registered.longitude', details.longitude ?? null);
      setSearchQuery(details.addressLine1 ?? suggestion.description);
      setSuggestions([]);
    } catch {
      setSuggestions([]);
    }
  };

  const onContinue = handleSubmit((values) => {
    syncFormToStore(values);
    goToStep(4);
  });

  if (isLoading) {
    return (
      <SMSScreen
        padded={false}
        safeTop={false}
        header={<OnboardingHeader currentStep={3} title="Business Address" />}
      >
        <SMSLoading fullScreen label="Loading business addresses..." />
      </SMSScreen>
    );
  }

  if (isError) {
    return (
      <SMSScreen
        safeTop={false}
        header={<OnboardingHeader currentStep={3} title="Business Address" />}
      >
        <SMSErrorState
          title="Could Not Load Addresses"
          message={loadError ?? 'Unable to load organization addresses.'}
          retryLabel="Retry"
          onRetry={() => {
            void refetch();
          }}
        />
      </SMSScreen>
    );
  }

  return (
    <SMSScreen
      scrollable
      keyboardAware
      padded={false}
      safeTop={false}
      isOffline={isOffline}
      header={
        <OnboardingHeader
          currentStep={3}
          title="Business Address"
          subtitle="Registered headquarters & billing address for invoices"
          onBackPress={() => {
            syncFormToStore({ registered: watch('registered'), billing: watch('billing') });
            goBackStep();
          }}
          onSaveDraftPress={() => {
            syncFormToStore({ registered: watch('registered'), billing: watch('billing') });
            void saveDraftToServer(3);
          }}
          onSelectStep={(stepNumber) => {
            syncFormToStore({ registered: watch('registered'), billing: watch('billing') });
            goToStep(stepNumber);
          }}
          isSaving={isSaving}
          hasUnsavedChanges={hasUnsavedChanges}
        />
      }
      footer={
        <BottomActionBar>
          <View style={styles.footerRow}>
            <View style={styles.footerHalf}>
              <SMSButton
                testID="address-back-button"
                title="Back"
                variant="outline"
                fullWidth
                onPress={() => {
                  syncFormToStore({ registered: watch('registered'), billing: watch('billing') });
                  goBackStep();
                }}
              />
            </View>
            <View style={styles.footerHalf}>
              <SMSButton
                testID="address-continue-button"
                title="Save & Continue"
                fullWidth
                disabled={isSaving}
                onPress={() => {
                  void onContinue();
                }}
              />
            </View>
          </View>
        </BottomActionBar>
      }
    >
      <View style={styles.body}>
        <SMSCard variant="elevated">
          <View style={styles.cardHeader}>
            <MapPin size={18} color={theme.colors.primary} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Registered Office Address
            </Text>
          </View>

          <View style={styles.fieldsGap}>
            <View>
              <SMSInput
                label="Search Address (Optional Autocomplete)"
                placeholder="Type street or locality..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                leftIcon={<Search size={16} color={theme.colors.textMuted} />}
                clearable
              />
              {searchingAddress ? (
                <Text style={{ marginTop: 4, color: theme.colors.textMuted, fontSize: 11 }}>
                  Searching address suggestions...
                </Text>
              ) : null}
              {suggestions.length > 0 ? (
                <View
                  style={[
                    styles.suggestionsList,
                    {
                      borderColor: theme.colors.border,
                      backgroundColor: theme.colors.surface,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  {suggestions.map((item) => (
                    <Pressable
                      key={item.placeId}
                      accessibilityRole="button"
                      onPress={() => {
                        void handleSelectSuggestion(item);
                      }}
                      style={[
                        styles.suggestionRow,
                        { borderBottomColor: theme.colors.borderSubtle },
                      ]}
                    >
                      <Text style={{ color: theme.colors.textPrimary, fontSize: 13 }}>
                        {item.description}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>

            <CountrySelector
              testID="registered-country-select"
              value={registeredCountry}
              error={errors.registered?.country?.message}
              onChange={(nextCountry) => {
                setValue('registered.country', nextCountry, { shouldValidate: true });
                setValue('registered.state', '', { shouldValidate: false });
              }}
            />

            <OnboardingFormField
              control={control}
              name="registered.addressLine1"
              label="Address Line 1"
              required
              placeholder="12 MG Road"
              testID="registered-line1-input"
            />

            <OnboardingFormField
              control={control}
              name="registered.addressLine2"
              label="Address Line 2"
              placeholder="Suite, Floor, Building (optional)"
              testID="registered-line2-input"
            />

            <OnboardingFormField
              control={control}
              name="registered.landmark"
              label="Landmark"
              placeholder="Near Trinity Circle (optional)"
              testID="registered-landmark-input"
            />

            <OnboardingFormField
              control={control}
              name="registered.city"
              label="City"
              required
              placeholder="Bengaluru"
              testID="registered-city-input"
            />

            {regCountryCfg?.states.length ? (
              <SelectField
                testID="registered-state-select"
                label="State / Province"
                required
                placeholder="Select state / province"
                value={watch('registered.state') || null}
                error={errors.registered?.state?.message}
                options={regCountryCfg.states.map((s) => ({ label: s, value: s }))}
                searchable
                onChange={(stateVal) =>
                  setValue('registered.state', stateVal, { shouldValidate: true })
                }
              />
            ) : (
              <OnboardingFormField
                control={control}
                name="registered.state"
                label="State / Province"
                required
                placeholder="State / Province"
                testID="registered-state-input"
              />
            )}

            <OnboardingFormField
              control={control}
              name="registered.postalCode"
              label={regCountryCfg?.postalLabel ?? 'Postal Code'}
              required
              placeholder={regCountryCfg?.postalPlaceholder ?? 'Postal code'}
              testID="registered-postal-input"
            />
          </View>
        </SMSCard>

        <SMSCard variant="outlined">
          <SMSSwitch
            testID="billing-same-switch"
            label="Billing address same as registered office"
            description="Automatically keep invoice correspondence synced with registered office"
            value={sameAsRegistered}
            onValueChange={(nextSame) =>
              setValue('billing.sameAsRegistered', nextSame, { shouldValidate: true })
            }
          />

          {!sameAsRegistered ? (
            <View style={[styles.fieldsGap, { marginTop: 14 }]}>
              <CountrySelector
                testID="billing-country-select"
                label="Billing Country"
                value={billingCountry}
                error={errors.billing?.country?.message}
                onChange={(nextCountry) => {
                  setValue('billing.country', nextCountry, { shouldValidate: true });
                  setValue('billing.state', '', { shouldValidate: false });
                }}
              />
              <OnboardingFormField
                control={control}
                name="billing.addressLine1"
                label="Billing Address Line 1"
                required
                placeholder="Street address"
                testID="billing-line1-input"
              />
              <OnboardingFormField
                control={control}
                name="billing.city"
                label="Billing City"
                required
                placeholder="City"
                testID="billing-city-input"
              />
              {billCountryCfg?.states.length ? (
                <SelectField
                  testID="billing-state-select"
                  label="Billing State / Province"
                  required
                  value={watch('billing.state') || null}
                  error={errors.billing?.state?.message}
                  options={billCountryCfg.states.map((s) => ({ label: s, value: s }))}
                  searchable
                  onChange={(stateVal) =>
                    setValue('billing.state', stateVal, { shouldValidate: true })
                  }
                />
              ) : (
                <OnboardingFormField
                  control={control}
                  name="billing.state"
                  label="Billing State / Province"
                  required
                  placeholder="State / Province"
                  testID="billing-state-input"
                />
              )}
              <OnboardingFormField
                control={control}
                name="billing.postalCode"
                label={billCountryCfg?.postalLabel ?? 'Billing Postal Code'}
                required
                placeholder={billCountryCfg?.postalPlaceholder ?? 'Postal code'}
                testID="billing-postal-input"
              />
            </View>
          ) : null}
        </SMSCard>
      </View>
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: 16,
    gap: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  fieldsGap: {
    gap: 14,
  },
  suggestionsList: {
    borderWidth: 1,
    marginTop: 6,
    overflow: 'hidden',
  },
  suggestionRow: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  footerHalf: {
    flex: 1,
  },
});
