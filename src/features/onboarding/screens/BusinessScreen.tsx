import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Building2, CheckCircle2, Globe, ImagePlus, UploadCloud, XCircle } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useNetworkStatus, useToast } from '@/hooks';
import { useResolvedImageSource } from '@/lib/media/mediaService';
import { BottomActionBar, SMSErrorState, SMSInput, SMSLoading, SMSScreen } from '@/components';
import { SMSAvatar, SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import { onboardingApi } from '../api/onboarding.api';
import { useSlugAvailabilityQuery } from '../api/onboarding.queries';
import {
  BusinessTypeSelector,
  OnboardingFormField,
  OnboardingHeader,
} from '../components';
import { useOnboarding, useOnboardingProgress } from '../hooks';
import { businessSchema, type BusinessStepValues } from '../schemas';
import { useOnboardingDraftStore } from '../store/onboardingDraftStore';
import { generateSlugFromName } from '../utils/payloadMapper';

export function BusinessScreen() {
  const theme = useSmsTheme();
  const { isOffline } = useNetworkStatus();
  const { showToast } = useToast();
  const { goToStep, goBackStep, isEditMode } = useOnboardingProgress(1);
  const {
    isSuperAdmin,
    targetOrganizationId,
    serverOrganisation,
    isLoading,
    isError,
    loadError,
    refetch,
    isSaving,
    draft,
    hasUnsavedChanges,
    saveDraftToServer,
  } = useOnboarding();

  const updateProfile = useOnboardingDraftStore((s) => s.updateProfile);
  const [slugEdited, setSlugEdited] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const {
    control,
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<BusinessStepValues>({
    resolver: zodResolver(businessSchema),
    defaultValues: {
      name: draft.profile.name,
      legalName: draft.profile.legalName,
      slug: draft.profile.slug,
      businessType: draft.profile.businessType,
      logoUrl: draft.profile.logoUrl,
      brandPrimaryColor: draft.profile.brandPrimaryColor || '#7E22CE',
      brandSecondaryColor: draft.profile.brandSecondaryColor || '#D4AF37',
    },
  });

  useEffect(() => {
    if (draft.organizationId) {
      reset({
        name: draft.profile.name,
        legalName: draft.profile.legalName,
        slug: draft.profile.slug,
        businessType: draft.profile.businessType,
        logoUrl: draft.profile.logoUrl,
        brandPrimaryColor: draft.profile.brandPrimaryColor || '#7E22CE',
        brandSecondaryColor: draft.profile.brandSecondaryColor || '#D4AF37',
      });
    }
  }, [
    draft.organizationId,
    draft.profile.name,
    draft.profile.legalName,
    draft.profile.slug,
    draft.profile.businessType,
    draft.profile.logoUrl,
    draft.profile.brandPrimaryColor,
    draft.profile.brandSecondaryColor,
    reset,
  ]);

  const currentName = watch('name');
  const currentSlug = watch('slug');
  const currentType = watch('businessType');
  const currentLogoUrl = watch('logoUrl');
  const logoPreviewSource = useResolvedImageSource(currentLogoUrl);

  const serverSlug = serverOrganisation?.slug ?? '';
  const slugQuery = useSlugAvailabilityQuery({
    isSuperAdmin,
    organizationId: targetOrganizationId,
    slug: currentSlug,
    currentServerSlug: serverSlug,
    enabled: Boolean(draft.organizationId && !draft.slugChangedAt),
  });

  const handleNameChange = (nextName: string) => {
    setValue('name', nextName, { shouldValidate: true });
    if (!slugEdited && !draft.slugChangedAt) {
      setValue('slug', generateSlugFromName(nextName), { shouldValidate: true });
    }
  };

  const handlePickLogo = async () => {
    setUploadError(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];

      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        setUploadError('Logo image must be 5 MB or smaller.');
        return;
      }

      setUploadingLogo(true);
      const uploaded = await onboardingApi.uploadLogoImage({
        uri: asset.uri,
        name: asset.fileName ?? `logo-${Date.now()}.png`,
        type: asset.mimeType ?? 'image/png',
      });
      setValue('logoUrl', uploaded.url);
      updateProfile({
        logoUrl: uploaded.url,
        logoSquareUrl: uploaded.url,
      });
      showToast({
        variant: 'success',
        title: 'Logo Uploaded',
        message: 'Organization logo updated.',
      });
    } catch {
      // Preserve existing logoUrl on upload failure (Module 01 PRD requirement)
      setUploadError('Could not upload logo right now. Your previous logo has been kept.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const onContinue = handleSubmit((values) => {
    if (slugQuery.data && !slugQuery.data.available && currentSlug !== serverSlug) {
      return;
    }
    updateProfile({
      name: values.name.trim(),
      legalName: values.legalName.trim(),
      slug: values.slug.trim().toLowerCase(),
      businessType: values.businessType,
      logoUrl: values.logoUrl,
      brandPrimaryColor: values.brandPrimaryColor || '#7E22CE',
      brandSecondaryColor: values.brandSecondaryColor || '#D4AF37',
    });
    goToStep(2);
  });

  if (isLoading) {
    return (
      <SMSScreen
        padded={false}
        safeTop={false}
        header={
          <OnboardingHeader
            currentStep={1}
            title="Business Information"
            subtitle="Loading your salon profile..."
          />
        }
      >
        <SMSLoading fullScreen label="Loading organization setup..." />
      </SMSScreen>
    );
  }

  if (isError) {
    return (
      <SMSScreen
        safeTop={false}
        header={
          <OnboardingHeader
            currentStep={1}
            title="Business Information"
            subtitle="Organization setup"
          />
        }
      >
        <SMSErrorState
          title="Could Not Load Organization"
          message={loadError ?? 'Unable to load organization setup details.'}
          retryLabel="Retry"
          onRetry={() => {
            void refetch();
          }}
        />
      </SMSScreen>
    );
  }

  const slugUnavailable =
    Boolean(slugQuery.data) && !slugQuery.data?.available && currentSlug !== serverSlug;

  return (
    <SMSScreen
      scrollable
      keyboardAware
      padded={false}
      safeTop={false}
      isOffline={isOffline}
      header={
        <OnboardingHeader
          currentStep={1}
          title="Business Information"
          subtitle="Tell customers who you are on invoices & booking portal"
          onBackPress={isEditMode ? () => goBackStep() : undefined}
          onSaveDraftPress={() => {
            updateProfile({
              name: currentName.trim(),
              slug: currentSlug.trim().toLowerCase(),
              businessType: currentType,
            });
            void saveDraftToServer(1);
          }}
          onSelectStep={goToStep}
          isSaving={isSaving}
          hasUnsavedChanges={hasUnsavedChanges}
        />
      }
      footer={
        <BottomActionBar>
          <View style={styles.footerActions}>
            <SMSButton
              testID="business-continue-button"
              title="Save & Continue"
              fullWidth
              size="lg"
              disabled={isSaving || uploadingLogo || slugUnavailable}
              onPress={() => {
                void onContinue();
              }}
            />
          </View>
        </BottomActionBar>
      }
    >
      <View style={styles.body}>
        <SMSCard variant="elevated">
          <View style={styles.sectionHeader}>
            <Building2 size={18} color={theme.colors.primary} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Brand Identity
            </Text>
            <SMSBadge
              label={draft.profile.status === 'active' ? 'Active' : 'Onboarding'}
              variant={draft.profile.status === 'active' ? 'success' : 'gold'}
              size="sm"
            />
          </View>

          <View style={styles.fieldsGap}>
            <Controller
              control={control}
              name="name"
              render={({ field: { onBlur, value }, fieldState: { error } }) => (
                <SMSInput
                  label="Business Display Name"
                  required
                  placeholder="Glow Beauty Salon"
                  value={value}
                  onChangeText={handleNameChange}
                  onBlur={onBlur}
                  error={error?.message}
                  testID="onboarding-business-name-input"
                />
              )}
            />

            <OnboardingFormField
              control={control}
              name="legalName"
              label="Legal / Registered Name"
              placeholder="Glow Beauty Wellness Pvt. Ltd. (optional)"
              helperText="Printed on tax invoices if different from trading name"
              testID="onboarding-legal-name-input"
            />

            <View>
              <Controller
                control={control}
                name="slug"
                render={({ field: { onBlur, value }, fieldState: { error } }) => (
                  <SMSInput
                    label="Customer Portal URL Slug"
                    required
                    placeholder="glow-beauty-salon"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!draft.slugChangedAt}
                    value={value}
                    onBlur={onBlur}
                    error={error?.message}
                    testID="onboarding-slug-input"
                    leftIcon={<Globe size={17} color={theme.colors.textMuted} />}
                    onChangeText={(val: string) => {
                      setSlugEdited(true);
                      const normalized = val
                        .toLowerCase()
                        .replace(/[^a-z0-9-]/g, '')
                        .replace(/--+/g, '-');
                      setValue('slug', normalized, { shouldValidate: true });
                    }}
                  />
                )}
              />

              {draft.slugChangedAt ? (
                <Text style={{ marginTop: 4, color: theme.colors.textMuted, fontSize: 11 }}>
                  Portal URL can only be changed once and is now locked.
                </Text>
              ) : slugQuery.isFetching ? (
                <Text style={{ marginTop: 4, color: theme.colors.textMuted, fontSize: 11 }}>
                  Checking portal URL availability...
                </Text>
              ) : slugQuery.data?.available && currentSlug !== serverSlug ? (
                <View style={styles.slugStatusRow}>
                  <CheckCircle2 size={14} color={theme.colors.success} />
                  <Text style={{ color: theme.colors.success, fontSize: 12, fontWeight: '600' }}>
                    Portal URL /book/{currentSlug} is available
                  </Text>
                </View>
              ) : slugUnavailable ? (
                <View style={styles.slugUnavailableBox}>
                  <View style={styles.slugStatusRow}>
                    <XCircle size={14} color={theme.colors.danger} />
                    <Text style={{ color: theme.colors.danger, fontSize: 12, fontWeight: '600' }}>
                      This URL slug is already in use.
                    </Text>
                  </View>
                  {slugQuery.data?.suggestions?.length ? (
                    <View style={styles.suggestionsRow}>
                      {slugQuery.data.suggestions.map((suggestion) => (
                        <Pressable
                          key={suggestion}
                          accessibilityRole="button"
                          onPress={() => {
                            setSlugEdited(true);
                            setValue('slug', suggestion, { shouldValidate: true });
                          }}
                          style={[
                            styles.suggestionChip,
                            {
                              backgroundColor: theme.colors.primarySoft,
                              borderColor: theme.colors.primaryBorder,
                              borderRadius: theme.radius.pill,
                            },
                          ]}
                        >
                          <Text style={{ color: theme.colors.primary, fontSize: 11, fontWeight: '600' }}>
                            {suggestion}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>
          </View>
        </SMSCard>

        <SMSCard variant="elevated">
          <BusinessTypeSelector
            value={currentType}
            onChange={(nextType) => setValue('businessType', nextType, { shouldValidate: true })}
            error={errors.businessType?.message}
            disabled={isSaving}
          />
        </SMSCard>

        <SMSCard variant="outlined">
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
              marginBottom: 10,
            }}
          >
            Salon Logo (Optional)
          </Text>

          <View style={styles.logoRow}>
            {logoPreviewSource ? (
              <Image
                source={logoPreviewSource}
                style={[styles.logoPreview, { borderColor: theme.colors.primaryBorder }]}
                contentFit="cover"
              />
            ) : (
              <SMSAvatar name={currentName || 'SMS'} size="lg" goldRing />
            )}

            <View style={styles.logoMeta}>
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  lineHeight: 17,
                  marginBottom: 8,
                }}
              >
                Square logo (JPG/PNG up to 5 MB) shown in headers & invoices.
              </Text>
              <SMSButton
                testID="upload-logo-button"
                title={uploadingLogo ? 'Uploading...' : currentLogoUrl ? 'Change Logo' : 'Choose Logo'}
                variant="secondary"
                size="sm"
                loading={uploadingLogo}
                disabled={uploadingLogo}
                leftIcon={
                  currentLogoUrl ? (
                    <UploadCloud size={15} color={theme.colors.primary} />
                  ) : (
                    <ImagePlus size={15} color={theme.colors.primary} />
                  )
                }
                onPress={() => {
                  void handlePickLogo();
                }}
              />
            </View>
          </View>

          {uploadError ? (
            <Text style={{ marginTop: 8, color: theme.colors.danger, fontSize: 12 }}>
              {uploadError}
            </Text>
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  fieldsGap: {
    gap: 14,
  },
  slugStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  slugUnavailableBox: {
    gap: 6,
  },
  suggestionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  suggestionChip: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  logoPreview: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
  },
  logoMeta: {
    flex: 1,
  },
  footerActions: {
    width: '100%',
  },
});
