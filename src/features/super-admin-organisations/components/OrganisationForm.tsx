import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  AlertCircle,
  Briefcase,
  Building2,
  CreditCard,
  Globe,
  ImagePlus,
  Sparkles,
  Store,
  UserCheck,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { onboardingApi } from '@/features/onboarding';
import {
  BUSINESS_TYPE_OPTIONS,
  getSupportedCurrencies,
  getSupportedTimezones,
  SUPPORTED_COUNTRIES,
} from '@/features/onboarding/utils/constants';
import {
  BottomActionBar,
  FormField,
  SelectField,
  SMSConfirmationDialog,
} from '@/components';
import { SMSAvatar, SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import {
  createOrganisationSchema,
  editOrganisationSchema,
  type OrganisationFormValues,
} from '../schemas/organisationForm.schema';
import type {
  CreateOrganisationRequestPayload,
  OperatingModeValue,
  SuperAdminOrganisationItem,
  UpdateOrganisationRequestPayload,
} from '../types';

export interface OrganisationFormProps {
  initialValues?: SuperAdminOrganisationItem | null;
  isEditMode?: boolean;
  loading?: boolean;
  serverError?: string | null;
  onSubmit: (payload: CreateOrganisationRequestPayload | UpdateOrganisationRequestPayload) => void;
}

const PLAN_OPTIONS = [
  { label: 'Basic Plan', value: 'Basic' },
  { label: 'Pro Plan', value: 'Pro' },
  { label: 'Enterprise Plan', value: 'Enterprise' },
  { label: 'Custom Plan', value: 'Custom' },
] as const;

const STATUS_OPTIONS = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
  { label: 'Suspended', value: 'suspended' },
] as const;

function buildDefaultValues(org?: SuperAdminOrganisationItem | null): OrganisationFormValues {
  const addr = org?.organizationAddresses?.[0];
  const sub = org?.subscription;
  const settings = org?.organizationSettings;
  const gst = org?.organizationTaxProfiles?.[0]?.taxIdentifierNumber ?? '';

  return {
    name: org?.name ?? '',
    code: org?.code ?? '',
    businessType: org?.businessType ?? 'salon',
    operatingMode: org?.operatingMode ?? 'INDIVIDUAL_WEBSITE',
    logoUrl: org?.logoUrl ?? '',
    description: org?.description ?? '',
    email: org?.email ?? '',
    phone: org?.phone ?? '',
    website: org?.website ?? '',
    addressLine1: addr?.addressLine1 ?? '',
    city: addr?.city ?? '',
    state: addr?.state ?? '',
    country: addr?.country ?? 'India',
    pincode: addr?.postalCode ?? '',
    gstNumber: gst,
    currency: settings?.currencyCode ?? 'INR',
    timeZone: settings?.timezone ?? 'Asia/Kolkata',
    ownerName: org?.users?.[0]?.displayName ?? '',
    ownerEmail: org?.users?.[0]?.email ?? '',
    ownerPhone: org?.users?.[0]?.phoneNumber ?? '',
    ownerPassword: '',
    subscriptionPlan: sub?.planName ?? 'Basic',
    subscriptionStartDate: sub?.startDate
      ? String(sub.startDate).slice(0, 10)
      : new Date().toISOString().slice(0, 10),
    subscriptionEndDate: sub?.endDate ? String(sub.endDate).slice(0, 10) : '',
    maxBranches: String(sub?.maxBranches ?? 1),
    maxUsers: String(sub?.maxUsers ?? 5),
    status:
      org?.status === 'inactive' || org?.status === 'suspended' ? org.status : 'active',
  };
}

export function OrganisationForm({
  initialValues = null,
  isEditMode = false,
  loading = false,
  serverError = null,
  onSubmit,
}: OrganisationFormProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<
    CreateOrganisationRequestPayload | UpdateOrganisationRequestPayload | null
  >(null);

  const schema = isEditMode ? editOrganisationSchema : createOrganisationSchema;
  const {
    control,
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<OrganisationFormValues>({
    resolver: zodResolver(schema),
    defaultValues: buildDefaultValues(initialValues),
  });

  useEffect(() => {
    if (initialValues) {
      reset(buildDefaultValues(initialValues));
    }
  }, [initialValues, reset]);

  const operatingMode = watch('operatingMode');
  const businessType = watch('businessType');
  const logoUrl = watch('logoUrl');
  const country = watch('country');
  const currency = watch('currency');
  const timeZone = watch('timeZone');
  const subscriptionPlan = watch('subscriptionPlan');
  const status = watch('status');
  const name = watch('name');

  const currencyOptions = getSupportedCurrencies().slice(0, 30).map((c) => ({
    label: c.label,
    value: c.code,
  }));
  const timezoneOptions = getSupportedTimezones().slice(0, 40).map((tz) => ({
    label: tz.label,
    value: tz.value,
  }));
  const countryOptions = SUPPORTED_COUNTRIES.map((c) => ({
    label: c.name,
    value: c.name,
  }));

  const handlePickLogo = async () => {
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (picked.canceled || !picked.assets[0]) return;
      setUploadingLogo(true);
      const asset = picked.assets[0];
      const uploaded = await onboardingApi.uploadLogoImage({
        uri: asset.uri,
        name: asset.fileName ?? `org-logo-${Date.now()}.png`,
        type: asset.mimeType ?? 'image/png',
      });
      setValue('logoUrl', uploaded.url);
      showToast({ variant: 'success', title: 'Logo Uploaded', message: 'Organisation logo saved.' });
    } catch {
      showToast({
        variant: 'error',
        title: 'Upload Failed',
        message: 'Could not upload logo right now.',
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleValidatedSubmit = handleSubmit((values) => {
    const common: UpdateOrganisationRequestPayload = {
      name: values.name.trim(),
      code: values.code.trim().toUpperCase(),
      businessType: values.businessType,
      operatingMode: values.operatingMode,
      ...(values.logoUrl.trim() ? { logoUrl: values.logoUrl.trim() } : {}),
      ...(values.description.trim() ? { description: values.description.trim() } : {}),
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
      ...(values.website.trim() ? { website: values.website.trim() } : {}),
      ...(values.addressLine1.trim() ? { addressLine1: values.addressLine1.trim() } : {}),
      ...(values.city.trim() ? { city: values.city.trim() } : {}),
      ...(values.state.trim() ? { state: values.state.trim() } : {}),
      ...(values.country.trim() ? { country: values.country.trim() } : {}),
      ...(values.pincode.trim() ? { pincode: values.pincode.trim() } : {}),
      ...(values.gstNumber.trim() ? { gstNumber: values.gstNumber.trim().toUpperCase() } : {}),
      currency: values.currency.trim().toUpperCase(),
      timeZone: values.timeZone.trim(),
      subscriptionPlan: values.subscriptionPlan,
      ...(values.subscriptionStartDate.trim()
        ? { subscriptionStartDate: values.subscriptionStartDate.trim() }
        : {}),
      ...(values.subscriptionEndDate.trim()
        ? { subscriptionEndDate: values.subscriptionEndDate.trim() }
        : {}),
      maxBranches: Math.max(1, Number(values.maxBranches) || 1),
      maxUsers: Math.max(1, Number(values.maxUsers) || 5),
      status: values.status,
    };

    const payload: CreateOrganisationRequestPayload | UpdateOrganisationRequestPayload = isEditMode
      ? common
      : {
          ...(common as CreateOrganisationRequestPayload),
          ownerName: values.ownerName.trim(),
          ownerEmail: values.ownerEmail.trim().toLowerCase(),
          ...(values.ownerPhone.trim() ? { ownerPhone: values.ownerPhone.trim() } : {}),
          ownerPassword: values.ownerPassword.trim() || 'Owner@123',
        };

    if (
      isEditMode &&
      initialValues?.operatingMode &&
      values.operatingMode !== initialValues.operatingMode
    ) {
      setPendingPayload(payload);
      return;
    }

    onSubmit(payload);
  });

  const renderModeCard = (
    mode: OperatingModeValue,
    title: string,
    description: string,
    IconComp: typeof Globe,
  ) => {
    const selected = operatingMode === mode;
    return (
      <Pressable
        key={mode}
        testID={`operating-mode-${mode}`}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        onPress={() => setValue('operatingMode', mode, { shouldValidate: true })}
        style={[
          styles.modeCard,
          {
            borderColor: selected ? theme.colors.primary : theme.colors.border,
            backgroundColor: selected ? theme.colors.primarySoft : theme.colors.input,
            borderRadius: theme.radius.md,
          },
        ]}
      >
        <View style={styles.modeHeader}>
          <IconComp size={18} color={selected ? theme.colors.primary : theme.colors.textMuted} />
          <Text
            style={{
              flex: 1,
              color: selected ? theme.colors.primary : theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            {title}
          </Text>
          {selected ? <SMSBadge label="Selected" variant="primary" size="sm" /> : null}
        </View>
        <Text style={{ color: theme.colors.textMuted, fontSize: 12, lineHeight: 17 }}>
          {description}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.root}>
      {serverError ? (
        <View
          testID="org-form-server-error"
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
          <Text style={{ flex: 1, color: theme.colors.danger, fontSize: 13 }}>{serverError}</Text>
        </View>
      ) : null}

      {/* Section 1: Operating Mode */}
      <SMSCard variant="elevated">
        <View style={styles.cardTitleRow}>
          <Sparkles size={17} color={theme.colors.primary} />
          <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
            Organisation Operating Mode
          </Text>
        </View>
        <View style={styles.modeList}>
          {renderModeCard(
            'INDIVIDUAL_WEBSITE',
            'Individual Salon Website',
            'Dedicated salon website & direct booking link.',
            Globe,
          )}
          {renderModeCard(
            'CENTRAL_MARKETPLACE',
            'Central Salon Marketplace',
            'Discoverable on the central consumer marketplace when published.',
            Store,
          )}
        </View>
      </SMSCard>

      {/* Section 2: Organisation Identity & Contact */}
      <SMSCard variant="elevated">
        <View style={styles.cardTitleRow}>
          <Building2 size={17} color={theme.colors.primary} />
          <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
            Organisation Details
          </Text>
        </View>

        <View style={styles.fieldsGap}>
          <View style={styles.logoRow}>
            {logoUrl ? (
              <Image
                source={{ uri: logoUrl }}
                style={[styles.logoImg, { borderColor: theme.colors.primaryBorder }]}
                contentFit="cover"
              />
            ) : (
              <SMSAvatar name={name || 'ORG'} size="lg" goldRing />
            )}
            <View style={styles.logoBtnWrap}>
              <SMSButton
                title={uploadingLogo ? 'Uploading...' : logoUrl ? 'Change Logo' : 'Upload Logo'}
                variant="secondary"
                size="sm"
                loading={uploadingLogo}
                disabled={uploadingLogo || loading}
                leftIcon={<ImagePlus size={15} color={theme.colors.primary} />}
                onPress={() => {
                  void handlePickLogo();
                }}
              />
            </View>
          </View>

          <FormField
            control={control}
            name="name"
            label="Organisation Name"
            required
            placeholder="Glamour Salon & Spa"
            testID="org-form-name-input"
          />

          <FormField
            control={control}
            name="code"
            label="Organisation Code"
            required
            placeholder="GLAM01"
            autoCapitalize="characters"
            editable={!isEditMode}
            testID="org-form-code-input"
          />

          <SelectField
            testID="org-form-business-type"
            label="Business Type"
            required
            options={BUSINESS_TYPE_OPTIONS.map((b) => ({ label: b.label, value: b.value }))}
            value={businessType}
            error={errors.businessType?.message}
            onChange={(val) =>
              setValue('businessType', val as OrganisationFormValues['businessType'], {
                shouldValidate: true,
              })
            }
          />

          <FormField
            control={control}
            name="email"
            label="Organisation Email"
            required
            placeholder="hello@glamoursalon.com"
            keyboardType="email-address"
            autoCapitalize="none"
            testID="org-form-email-input"
          />

          <FormField
            control={control}
            name="phone"
            label="Organisation Phone"
            required
            placeholder="+919876543210"
            keyboardType="phone-pad"
            testID="org-form-phone-input"
          />

          <FormField
            control={control}
            name="website"
            label="Website (Optional)"
            placeholder="https://glamoursalon.com"
            autoCapitalize="none"
          />

          <FormField
            control={control}
            name="addressLine1"
            label="Registered Street Address"
            placeholder="12 MG Road"
          />

          <View style={styles.twoCol}>
            <View style={styles.halfCol}>
              <FormField control={control} name="city" label="City" placeholder="Bengaluru" />
            </View>
            <View style={styles.halfCol}>
              <FormField control={control} name="state" label="State" placeholder="Karnataka" />
            </View>
          </View>

          <View style={styles.twoCol}>
            <View style={styles.halfCol}>
              <SelectField
                label="Country"
                options={countryOptions}
                value={country || null}
                onChange={(val) => setValue('country', val)}
              />
            </View>
            <View style={styles.halfCol}>
              <FormField control={control} name="pincode" label="Pincode / ZIP" placeholder="560001" />
            </View>
          </View>
        </View>
      </SMSCard>

      {/* Section 3: Financial & Regional */}
      <SMSCard variant="elevated">
        <View style={styles.cardTitleRow}>
          <Briefcase size={17} color={theme.colors.primary} />
          <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
            Business & Regional Defaults
          </Text>
        </View>
        <View style={styles.fieldsGap}>
          <FormField
            control={control}
            name="gstNumber"
            label="GST / Tax Number (Optional)"
            placeholder="27AAAAA0000A1Z5"
            autoCapitalize="characters"
          />
          <SelectField
            label="Operating Currency"
            required
            options={currencyOptions}
            value={currency}
            searchable
            error={errors.currency?.message}
            onChange={(val) => setValue('currency', val, { shouldValidate: true })}
          />
          <SelectField
            label="Timezone"
            required
            options={timezoneOptions}
            value={timeZone}
            searchable
            error={errors.timeZone?.message}
            onChange={(val) => setValue('timeZone', val, { shouldValidate: true })}
          />
        </View>
      </SMSCard>

      {/* Section 4: Initial Owner Account (Create mode only, matches web OrganisationForm.jsx) */}
      {!isEditMode ? (
        <SMSCard variant="elevated">
          <View style={styles.cardTitleRow}>
            <UserCheck size={17} color={theme.colors.success} />
            <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
              Initial Owner Account
            </Text>
          </View>
          <View style={styles.fieldsGap}>
            <FormField
              control={control}
              name="ownerName"
              label="Owner Full Name"
              required
              placeholder="Riya Sharma"
              testID="org-form-owner-name-input"
            />
            <FormField
              control={control}
              name="ownerEmail"
              label="Owner Login Email"
              required
              placeholder="owner@glamoursalon.com"
              keyboardType="email-address"
              autoCapitalize="none"
              testID="org-form-owner-email-input"
            />
            <FormField
              control={control}
              name="ownerPhone"
              label="Owner Phone (Optional)"
              placeholder="+919876543210"
              keyboardType="phone-pad"
            />
            <FormField
              control={control}
              name="ownerPassword"
              label="Initial Owner Password"
              placeholder="Leave blank to use default Owner@123"
              helperText="Defaults to Owner@123 if left blank (matches backend contract)"
              secureTextEntry
            />
          </View>
        </SMSCard>
      ) : null}

      {/* Section 5: Subscription & Status */}
      <SMSCard variant="elevated">
        <View style={styles.cardTitleRow}>
          <CreditCard size={17} color={theme.colors.gold} />
          <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
            Subscription & Entitlements
          </Text>
        </View>
        <View style={styles.fieldsGap}>
          <SelectField
            testID="org-form-plan-select"
            label="Subscription Plan"
            required
            options={PLAN_OPTIONS}
            value={subscriptionPlan}
            error={errors.subscriptionPlan?.message}
            onChange={(val) => setValue('subscriptionPlan', val, { shouldValidate: true })}
          />
          <View style={styles.twoCol}>
            <View style={styles.halfCol}>
              <FormField
                control={control}
                name="maxBranches"
                label="Max Branches"
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.halfCol}>
              <FormField
                control={control}
                name="maxUsers"
                label="Max Users"
                keyboardType="number-pad"
              />
            </View>
          </View>
          <SelectField
            testID="org-form-status-select"
            label="Organisation Status"
            required
            options={STATUS_OPTIONS}
            value={status}
            error={errors.status?.message}
            onChange={(val) =>
              setValue('status', val as 'active' | 'inactive' | 'suspended', {
                shouldValidate: true,
              })
            }
          />
        </View>
      </SMSCard>

      <BottomActionBar>
        <SMSButton
          testID="org-form-submit-button"
          title={
            loading
              ? isEditMode
                ? 'Saving Changes...'
                : 'Creating Organisation...'
              : isEditMode
                ? 'Save Organisation Changes'
                : 'Create Organisation'
          }
          loading={loading}
          disabled={loading || uploadingLogo}
          fullWidth
          size="lg"
          onPress={() => {
            void handleValidatedSubmit();
          }}
        />
      </BottomActionBar>

      <SMSConfirmationDialog
        visible={Boolean(pendingPayload)}
        title="Confirm Operating Mode Change?"
        message="Changing the organisation operating mode updates how customers discover and book appointments for this salon."
        confirmLabel="Confirm Change"
        cancelLabel="Cancel"
        onCancel={() => setPendingPayload(null)}
        onConfirm={() => {
          const payload = pendingPayload;
          setPendingPayload(null);
          if (payload) onSubmit(payload);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 14,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  modeList: {
    gap: 10,
  },
  modeCard: {
    borderWidth: 1.5,
    padding: 12,
    gap: 6,
  },
  modeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fieldsGap: {
    gap: 14,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoImg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
  },
  logoBtnWrap: {
    flex: 1,
    alignItems: 'flex-start',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  halfCol: {
    flex: 1,
  },
});
