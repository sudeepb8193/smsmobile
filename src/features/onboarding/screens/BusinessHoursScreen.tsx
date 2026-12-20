import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useNetworkStatus } from '@/hooks';
import {
  BottomActionBar,
  SMSConfirmationDialog,
  SMSErrorState,
  SMSLoading,
  SMSScreen,
} from '@/components';
import { SMSButton } from '@/components/ui';
import {
  BusinessHoursEditor,
  OnboardingHeader,
  OnboardingSummary,
} from '../components';
import { useOnboarding, useOnboardingProgress } from '../hooks';
import { businessHoursStepSchema } from '../schemas';
import { useOnboardingDraftStore } from '../store/onboardingDraftStore';
import type { OrganisationSetupBusinessHour } from '../types';

export function BusinessHoursScreen() {
  const theme = useSmsTheme();
  const { isOffline } = useNetworkStatus();
  const { goToStep, goBackStep } = useOnboardingProgress(5);
  const {
    isLoading,
    isError,
    loadError,
    refetch,
    isSaving,
    saveError,
    draft,
    hasUnsavedChanges,
    saveDraftToServer,
    completeOnboarding,
  } = useOnboarding();

  const updateBusinessHours = useOnboardingDraftStore((s) => s.updateBusinessHours);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const dayErrors = useMemo(() => {
    const map: Record<number, string | undefined> = {};
    const parsed = businessHoursStepSchema.safeParse({ businessHours: draft.businessHours });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'businessHours' && typeof issue.path[1] === 'number') {
          const day = draft.businessHours[issue.path[1]];
          if (day && !map[day.dayOfWeek]) {
            map[day.dayOfWeek] = issue.message;
          }
        }
      }
    }
    return map;
  }, [draft.businessHours]);

  const handleChangeDay = (
    dayOfWeek: number,
    patch: Partial<OrganisationSetupBusinessHour>,
  ) => {
    setValidationError(null);
    const next = draft.businessHours.map((item) =>
      item.dayOfWeek === dayOfWeek ? { ...item, ...patch } : item,
    );
    updateBusinessHours(next);
  };

  const handleCopyMonday = () => {
    setValidationError(null);
    const monday = draft.businessHours.find((d) => d.dayOfWeek === 1);
    if (!monday) return;
    const next = draft.businessHours.map((item) => ({
      ...monday,
      dayOfWeek: item.dayOfWeek,
    }));
    updateBusinessHours(next);
  };

  const handlePressComplete = () => {
    const parsed = businessHoursStepSchema.safeParse({ businessHours: draft.businessHours });
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ?? 'Please resolve invalid business hour schedules.',
      );
      return;
    }
    setValidationError(null);
    setConfirmVisible(true);
  };

  const handleConfirmSubmit = async () => {
    setConfirmVisible(false);
    try {
      await completeOnboarding();
    } catch {
      // Errors are surfaced via saveError and SMSToast.
    }
  };

  if (isLoading) {
    return (
      <SMSScreen
        padded={false}
        safeTop={false}
        header={<OnboardingHeader currentStep={5} title="Business Hours" />}
      >
        <SMSLoading fullScreen label="Loading weekly business hours..." />
      </SMSScreen>
    );
  }

  if (isError) {
    return (
      <SMSScreen
        safeTop={false}
        header={<OnboardingHeader currentStep={5} title="Business Hours" />}
      >
        <SMSErrorState
          title="Could Not Load Schedule"
          message={loadError ?? 'Unable to load default business hours.'}
          retryLabel="Retry"
          onRetry={() => {
            void refetch();
          }}
        />
      </SMSScreen>
    );
  }

  const displayError = validationError ?? saveError;

  return (
    <SMSScreen
      scrollable
      keyboardAware
      padded={false}
      safeTop={false}
      isOffline={isOffline}
      header={
        <OnboardingHeader
          currentStep={5}
          title="Business Hours"
          subtitle="Organization-wide opening hours & review before completion"
          onBackPress={() => goBackStep()}
          onSaveDraftPress={() => {
            void saveDraftToServer(5);
          }}
          onSelectStep={goToStep}
          isSaving={isSaving}
          hasUnsavedChanges={hasUnsavedChanges}
        />
      }
      footer={
        <BottomActionBar>
          <View style={styles.footerRow}>
            <View style={styles.footerBack}>
              <SMSButton
                testID="hours-back-button"
                title="Back"
                variant="outline"
                fullWidth
                disabled={isSaving}
                onPress={() => goBackStep()}
              />
            </View>
            <View style={styles.footerSubmit}>
              <SMSButton
                testID="complete-onboarding-button"
                title={isSaving ? 'Saving Setup...' : 'Complete Setup'}
                fullWidth
                loading={isSaving}
                disabled={isSaving}
                onPress={handlePressComplete}
              />
            </View>
          </View>
        </BottomActionBar>
      }
    >
      <View style={styles.body}>
        {displayError ? (
          <View
            testID="hours-error-banner"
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
            <AlertCircle size={18} color={theme.colors.danger} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.danger,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.medium,
              }}
            >
              {displayError}
            </Text>
          </View>
        ) : null}

        <BusinessHoursEditor
          hours={draft.businessHours}
          onChangeDay={handleChangeDay}
          onCopyMondayToAll={handleCopyMonday}
          dayErrors={dayErrors}
          disabled={isSaving}
        />

        <OnboardingSummary draft={draft} />

        <SMSConfirmationDialog
          testID="onboarding-complete-dialog"
          visible={confirmVisible}
          title="Finish Organization Setup?"
          message="This saves your business identity, contacts, address, regional defaults, and weekly opening hours to the server."
          confirmLabel="Save & Continue"
          cancelLabel="Review"
          loading={isSaving}
          onCancel={() => setConfirmVisible(false)}
          onConfirm={() => {
            void handleConfirmSubmit();
          }}
        />
      </View>
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: 16,
    gap: 14,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  footerBack: {
    flex: 1,
  },
  footerSubmit: {
    flex: 2,
  },
});
