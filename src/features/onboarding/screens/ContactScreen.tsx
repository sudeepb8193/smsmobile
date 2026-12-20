import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import { CheckCircle2, Mail, Phone, Plus, ShieldCheck, Trash2, User } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useNetworkStatus } from '@/hooks';
import { BottomActionBar, SelectField, SMSErrorState, SMSLoading, SMSScreen } from '@/components';
import { SMSBadge, SMSButton, SMSCard, SMSCheckbox, SMSSwitch } from '@/components/ui';
import { OnboardingFormField, OnboardingHeader } from '../components';
import { useOnboarding, useOnboardingProgress } from '../hooks';
import { contactStepSchema, type ContactStepValues } from '../schemas';
import { useOnboardingDraftStore } from '../store/onboardingDraftStore';
import type { ContactTypeValue } from '../types';
import { PHONE_CODE_OPTIONS } from '../utils/constants';

const CONTACT_TYPE_LABELS: Record<ContactTypeValue, string> = {
  primary: 'Primary Contact',
  support: 'Customer Support',
  billing: 'Billing Contact',
  emergency: 'Emergency Escalation',
};

const SECONDARY_TYPE_OPTIONS: { label: string; value: ContactTypeValue }[] = [
  { label: 'Customer Support', value: 'support' },
  { label: 'Billing Contact', value: 'billing' },
  { label: 'Emergency Escalation', value: 'emergency' },
];

export function ContactScreen() {
  const theme = useSmsTheme();
  const { isOffline } = useNetworkStatus();
  const { goToStep, goBackStep } = useOnboardingProgress(2);
  const {
    isLoading,
    isError,
    loadError,
    refetch,
    isSaving,
    draft,
    hasUnsavedChanges,
    saveDraftToServer,
    sendContactVerificationEmail,
  } = useOnboarding();

  const updateContacts = useOnboardingDraftStore((s) => s.updateContacts);

  const {
    control,
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactStepValues>({
    resolver: zodResolver(contactStepSchema),
    defaultValues: {
      contacts: draft.contacts,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'contacts',
  });

  useEffect(() => {
    if (draft.organizationId) {
      reset({ contacts: draft.contacts });
    }
  }, [draft.organizationId, draft.contacts, reset]);

  const contactsWatch = watch('contacts');

  const phoneCodeOptions = PHONE_CODE_OPTIONS.map((item) => ({
    label: item.label,
    value: item.value,
  }));

  const onContinue = handleSubmit((values) => {
    updateContacts(values.contacts);
    goToStep(3);
  });

  if (isLoading) {
    return (
      <SMSScreen
        padded={false}
        safeTop={false}
        header={<OnboardingHeader currentStep={2} title="Contact Information" />}
      >
        <SMSLoading fullScreen label="Loading contact details..." />
      </SMSScreen>
    );
  }

  if (isError) {
    return (
      <SMSScreen
        safeTop={false}
        header={<OnboardingHeader currentStep={2} title="Contact Information" />}
      >
        <SMSErrorState
          title="Could Not Load Contacts"
          message={loadError ?? 'Unable to load contact settings.'}
          retryLabel="Retry"
          onRetry={() => {
            void refetch();
          }}
        />
      </SMSScreen>
    );
  }

  const addSecondaryContact = () => {
    const existingTypes = new Set(contactsWatch.map((c) => c.contactType));
    const nextType: ContactTypeValue =
      !existingTypes.has('support')
        ? 'support'
        : !existingTypes.has('billing')
          ? 'billing'
          : 'emergency';

    append({
      contactType: nextType,
      contactName: '',
      phoneCountryCode: contactsWatch[0]?.phoneCountryCode || '+91',
      phoneNumber: '',
      email: '',
      emailVerified: false,
      isDefaultPublic: false,
      sameAsPrimary: false,
    });
  };

  return (
    <SMSScreen
      scrollable
      keyboardAware
      padded={false}
      safeTop={false}
      isOffline={isOffline}
      header={
        <OnboardingHeader
          currentStep={2}
          title="Contact Information"
          subtitle="How customers & billing reach your organization"
          onBackPress={() => {
            updateContacts(contactsWatch);
            goBackStep();
          }}
          onSaveDraftPress={() => {
            updateContacts(contactsWatch);
            void saveDraftToServer(2);
          }}
          onSelectStep={(stepNumber) => {
            updateContacts(contactsWatch);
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
                testID="contact-back-button"
                title="Back"
                variant="outline"
                fullWidth
                onPress={() => {
                  updateContacts(contactsWatch);
                  goBackStep();
                }}
              />
            </View>
            <View style={styles.footerHalf}>
              <SMSButton
                testID="contact-continue-button"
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
        {fields.map((field, index) => {
          const item = contactsWatch[index] ?? field;
          const isPrimary = item.contactType === 'primary';
          const contactErrors = errors.contacts?.[index];

          return (
            <SMSCard key={field.id} variant="elevated">
              <View style={styles.cardHeader}>
                <View style={styles.cardTitleWrap}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.md,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {CONTACT_TYPE_LABELS[item.contactType]}
                  </Text>
                  {isPrimary ? (
                    <SMSBadge label="Required" variant="primary" size="sm" />
                  ) : null}
                  {item.emailVerified ? (
                    <SMSBadge label="Verified" variant="success" size="sm" />
                  ) : null}
                </View>

                {!isPrimary ? (
                  <SMSButton
                    title="Remove"
                    variant="ghost"
                    size="sm"
                    leftIcon={<Trash2 size={14} color={theme.colors.danger} />}
                    onPress={() => remove(index)}
                  />
                ) : null}
              </View>

              <View style={styles.fieldsGap}>
                {!isPrimary ? (
                  <>
                    <SelectField
                      label="Contact Role"
                      options={SECONDARY_TYPE_OPTIONS}
                      value={item.contactType}
                      onChange={(nextType) =>
                        setValue(`contacts.${index}.contactType`, nextType as ContactTypeValue, {
                          shouldValidate: true,
                        })
                      }
                    />
                    <SMSSwitch
                      testID={`contact-same-primary-${index}`}
                      label="Same as primary contact"
                      description="Use primary phone & email automatically"
                      value={Boolean(item.sameAsPrimary)}
                      onValueChange={(nextSame) =>
                        setValue(`contacts.${index}.sameAsPrimary`, nextSame, {
                          shouldValidate: true,
                        })
                      }
                    />
                  </>
                ) : null}

                {isPrimary || !item.sameAsPrimary ? (
                  <>
                    <OnboardingFormField
                      control={control}
                      name={`contacts.${index}.contactName`}
                      label="Contact Person Name"
                      required={isPrimary}
                      placeholder="Riya Sharma"
                      testID={`contact-name-input-${index}`}
                      leftIcon={<User size={17} color={theme.colors.textMuted} />}
                    />

                    <View style={styles.phoneRow}>
                      <View style={styles.codeCol}>
                        <SelectField
                          testID={`contact-country-code-${index}`}
                          label="Code"
                          options={phoneCodeOptions}
                          value={item.phoneCountryCode || '+91'}
                          onChange={(code) =>
                            setValue(`contacts.${index}.phoneCountryCode`, code, {
                              shouldValidate: true,
                            })
                          }
                          searchable
                        />
                      </View>
                      <View style={styles.phoneCol}>
                        <OnboardingFormField
                          control={control}
                          name={`contacts.${index}.phoneNumber`}
                          label="Phone Number"
                          required={isPrimary}
                          placeholder="9876543210"
                          keyboardType="phone-pad"
                          testID={`contact-phone-input-${index}`}
                          leftIcon={<Phone size={17} color={theme.colors.textMuted} />}
                        />
                      </View>
                    </View>

                    <OnboardingFormField
                      control={control}
                      name={`contacts.${index}.email`}
                      label="Business Email"
                      required={isPrimary}
                      placeholder="hello@glowbeauty.in"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      testID={`contact-email-input-${index}`}
                      leftIcon={<Mail size={17} color={theme.colors.textMuted} />}
                    />

                    {item.id && item.email && !item.emailVerified ? (
                      <SMSButton
                        title="Resend Verification Email"
                        variant="outline"
                        size="sm"
                        leftIcon={<ShieldCheck size={15} color={theme.colors.primary} />}
                        onPress={() => {
                          if (item.id) {
                            void sendContactVerificationEmail(item.id);
                          }
                        }}
                      />
                    ) : item.emailVerified ? (
                      <View style={styles.verifiedRow}>
                        <CheckCircle2 size={14} color={theme.colors.success} />
                        <Text style={{ color: theme.colors.success, fontSize: 12, fontWeight: '600' }}>
                          Email verified
                        </Text>
                      </View>
                    ) : null}
                  </>
                ) : null}

                <SMSCheckbox
                  testID={`contact-public-checkbox-${index}`}
                  checked={Boolean(item.isDefaultPublic)}
                  onChange={(checked) => {
                    contactsWatch.forEach((_, idx) => {
                      if (idx === index) {
                        setValue(`contacts.${idx}.isDefaultPublic`, checked);
                      } else if (checked) {
                        setValue(`contacts.${idx}.isDefaultPublic`, false);
                      }
                    });
                  }}
                  label="Show as public contact on booking portal"
                />

                {contactErrors?.root?.message ? (
                  <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
                    {contactErrors.root.message}
                  </Text>
                ) : null}
              </View>
            </SMSCard>
          );
        })}

        {fields.length < 4 ? (
          <SMSButton
            testID="add-secondary-contact-button"
            title="Add Support, Billing or Emergency Contact"
            variant="secondary"
            leftIcon={<Plus size={16} color={theme.colors.primary} />}
            onPress={addSecondaryContact}
            fullWidth
          />
        ) : null}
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
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 8,
  },
  cardTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    flex: 1,
  },
  fieldsGap: {
    gap: 14,
  },
  phoneRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  codeCol: {
    width: 126,
  },
  phoneCol: {
    flex: 1,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  footerHalf: {
    flex: 1,
  },
});
