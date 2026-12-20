import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { AlertTriangle, Calendar, Globe2 } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useNetworkStatus } from '@/hooks';
import { BottomActionBar, SelectField, SMSErrorState, SMSLoading, SMSScreen } from '@/components';
import { SMSButton, SMSCard } from '@/components/ui';
import { CurrencySelector, OnboardingHeader, TimezoneSelector } from '../components';
import { useOnboarding, useOnboardingProgress } from '../hooks';
import { regionalSchema, type RegionalStepValues } from '../schemas';
import { useOnboardingDraftStore } from '../store/onboardingDraftStore';
import {
  CURRENCY_POSITION_OPTIONS,
  DATE_FORMAT_OPTIONS,
  FIRST_DAY_OF_WEEK_OPTIONS,
  FISCAL_MONTH_OPTIONS,
  LANGUAGE_OPTIONS,
  TIME_FORMAT_OPTIONS,
} from '../utils/constants';

export function RegionalScreen() {
  const theme = useSmsTheme();
  const { isOffline } = useNetworkStatus();
  const { goToStep, goBackStep } = useOnboardingProgress(4);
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

  const updateSettings = useOnboardingDraftStore((s) => s.updateSettings);

  const {
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<RegionalStepValues>({
    resolver: zodResolver(regionalSchema),
    defaultValues: draft.settings,
  });

  useEffect(() => {
    if (draft.organizationId) {
      reset(draft.settings);
    }
  }, [draft.organizationId, draft.settings, reset]);

  const currentValues = watch();
  const currencyChangedFromServer =
    Boolean(draft.originalCurrencyCode) &&
    currentValues.currencyCode !== draft.originalCurrencyCode;

  const onContinue = handleSubmit((values) => {
    updateSettings(values);
    goToStep(5);
  });

  if (isLoading) {
    return (
      <SMSScreen
        padded={false}
        safeTop={false}
        header={<OnboardingHeader currentStep={4} title="Regional Settings" />}
      >
        <SMSLoading fullScreen label="Loading regional settings..." />
      </SMSScreen>
    );
  }

  if (isError) {
    return (
      <SMSScreen
        safeTop={false}
        header={<OnboardingHeader currentStep={4} title="Regional Settings" />}
      >
        <SMSErrorState
          title="Could Not Load Regional Settings"
          message={loadError ?? 'Unable to load currency and timezone configuration.'}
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
          currentStep={4}
          title="Regional Settings"
          subtitle="Currency, timezone & formatting defaults across invoices and schedules"
          onBackPress={() => {
            updateSettings(currentValues);
            goBackStep();
          }}
          onSaveDraftPress={() => {
            updateSettings(currentValues);
            void saveDraftToServer(4);
          }}
          onSelectStep={(stepNumber) => {
            updateSettings(currentValues);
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
                testID="regional-back-button"
                title="Back"
                variant="outline"
                fullWidth
                onPress={() => {
                  updateSettings(currentValues);
                  goBackStep();
                }}
              />
            </View>
            <View style={styles.footerHalf}>
              <SMSButton
                testID="regional-continue-button"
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
            <Globe2 size={18} color={theme.colors.primary} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Currency & Timezone
            </Text>
          </View>

          <View style={styles.fieldsGap}>
            <CurrencySelector
              value={currentValues.currencyCode}
              symbolPosition={currentValues.currencySymbolPosition}
              decimalPlaces={currentValues.currencyDecimalPlaces as 0 | 2}
              error={errors.currencyCode?.message}
              disabled={isSaving}
              onChange={(code, defaultDecimals) => {
                setValue('currencyCode', code, { shouldValidate: true });
                setValue('currencyDecimalPlaces', defaultDecimals, { shouldValidate: true });
              }}
            />

            {currencyChangedFromServer ? (
              <View
                style={[
                  styles.warningBox,
                  {
                    backgroundColor: theme.colors.warningSoft,
                    borderColor: theme.colors.warning,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <AlertTriangle size={16} color={theme.colors.warning} />
                <Text
                  style={{
                    flex: 1,
                    color: theme.colors.textSecondary,
                    fontSize: 12,
                    lineHeight: 17,
                  }}
                >
                  Changing operating currency does not convert historical invoices. If financial
                  transactions already exist, the backend locks currency edits.
                </Text>
              </View>
            ) : null}

            <SelectField
              testID="currency-position-select"
              label="Currency Symbol Placement"
              options={CURRENCY_POSITION_OPTIONS}
              value={currentValues.currencySymbolPosition}
              error={errors.currencySymbolPosition?.message}
              onChange={(val) =>
                setValue('currencySymbolPosition', val as 'prefix' | 'suffix', {
                  shouldValidate: true,
                })
              }
            />

            <SelectField
              testID="currency-decimals-select"
              label="Currency Decimal Places"
              options={[
                { label: '2 Decimals (e.g. 100.00)', value: '2' },
                { label: '0 Decimals (e.g. 100)', value: '0' },
              ]}
              value={String(currentValues.currencyDecimalPlaces)}
              error={errors.currencyDecimalPlaces?.message}
              onChange={(val) =>
                setValue('currencyDecimalPlaces', val === '0' ? 0 : 2, {
                  shouldValidate: true,
                })
              }
            />

            <TimezoneSelector
              value={currentValues.timezone}
              error={errors.timezone?.message}
              disabled={isSaving}
              onChange={(tz) => setValue('timezone', tz, { shouldValidate: true })}
            />
          </View>
        </SMSCard>

        <SMSCard variant="elevated">
          <View style={styles.cardHeader}>
            <Calendar size={18} color={theme.colors.primary} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Locale & Calendar Formats
            </Text>
          </View>

          <View style={styles.fieldsGap}>
            <SelectField
              testID="date-format-select"
              label="Date Format"
              options={DATE_FORMAT_OPTIONS}
              value={currentValues.dateFormat}
              error={errors.dateFormat?.message}
              onChange={(val) =>
                setValue(
                  'dateFormat',
                  val as 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD',
                  { shouldValidate: true },
                )
              }
            />

            <SelectField
              testID="time-format-select"
              label="Time Display Format"
              options={TIME_FORMAT_OPTIONS}
              value={currentValues.timeFormat}
              error={errors.timeFormat?.message}
              onChange={(val) =>
                setValue('timeFormat', val as 'h12' | 'h24', { shouldValidate: true })
              }
            />

            <SelectField
              testID="first-day-select"
              label="Calendar First Day of Week"
              options={FIRST_DAY_OF_WEEK_OPTIONS}
              value={String(currentValues.firstDayOfWeek)}
              error={errors.firstDayOfWeek?.message}
              onChange={(val) =>
                setValue('firstDayOfWeek', val === '0' ? 0 : 1, { shouldValidate: true })
              }
            />

            <SelectField
              testID="language-select"
              label="Default System Language"
              options={LANGUAGE_OPTIONS}
              value={currentValues.languageCode}
              error={errors.languageCode?.message}
              onChange={(val) =>
                setValue('languageCode', val, { shouldValidate: true })
              }
            />

            <SelectField
              testID="fiscal-month-select"
              label="Fiscal Year Start Month"
              options={FISCAL_MONTH_OPTIONS}
              value={String(currentValues.fiscalYearStartMonth)}
              error={errors.fiscalYearStartMonth?.message}
              onChange={(val) =>
                setValue('fiscalYearStartMonth', Number(val), { shouldValidate: true })
              }
            />
          </View>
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
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  footerHalf: {
    flex: 1,
  },
});
