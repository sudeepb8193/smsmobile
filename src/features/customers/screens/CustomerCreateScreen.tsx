import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import {
  AlertTriangle,
  Camera,
  ExternalLink,
  Save,
  User,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import {
  useAuth,
  useBranch,
  useToast,
} from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import {
  uploadMedia,
  useResolvedImageSource,
} from '@/lib/media/mediaService';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import {
  SMSButton,
  SMSCard,
  SMSInput,
  SMSSwitch,
  SMSTextarea,
} from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { AddressAutocompleteField } from '../components/AddressAutocompleteField';
import {
  useCustomerBranchesLookup,
  useCustomerMutations,
  useCustomerStaffLookup,
  useDuplicateCheck,
} from '../hooks/useCustomers';
import type {
  AddressType,
  CommunicationChannel,
} from '../types';
import { isValidEmail, isValidPhone } from '../utils/customerHelpers';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function CustomerCreateScreen() {
  const theme = useSmsTheme();
  const router = useRouter();
  const { showToast } = useToast();
  const { user, role } = useAuth();
  const { selectedOrganization, selectedBranch } = useBranch();

  const isSuperAdmin =
    String(role ?? user?.roleSlug ?? '')
      .toUpperCase()
      .replace(/[\s-]+/g, '_') === 'SUPER_ADMIN';
  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? user?.organizationId ?? null
    : user?.organizationId ?? null;
  const activeBranchId = selectedBranch?.id ?? '';

  const branchesQuery = useCustomerBranchesLookup(effectiveOrgId);
  const branches = branchesQuery.data ?? [];
  const { createCustomer } = useCustomerMutations(effectiveOrgId);

  const [fullName, setFullName] = useState('');
  const [phoneCountryCode, setPhoneCountryCode] = useState('+1');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState<Date | null>(null);
  const [gender, setGender] = useState('');
  const [registrationSource, setRegistrationSource] = useState('walk_in');
  const [registeredBranchId, setRegisteredBranchId] = useState('');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [tagsText, setTagsText] = useState('');
  const [confirmFuzzyDuplicate, setConfirmFuzzyDuplicate] = useState(false);

  const [preferredBranchId, setPreferredBranchId] = useState('');
  const [preferredStaffId, setPreferredStaffId] = useState('');
  const [preferredCommunicationChannel, setPreferredCommunicationChannel] =
    useState<CommunicationChannel>('sms');
  const [languagePreference, setLanguagePreference] = useState('en');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [allergyNotes, setAllergyNotes] = useState('');
  const [patchTestOnFile, setPatchTestOnFile] = useState(false);

  const [addInitialAddress, setAddInitialAddress] = useState(false);
  const [addressType, setAddressType] = useState<AddressType>('home');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [countryCode, setCountryCode] = useState('IN');

  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [serverError, setServerError] = useState('');
  const [debouncedDup, setDebouncedDup] = useState({
    email: '',
    phoneNumber: '',
    phoneCountryCode: '+1',
  });

  const resolvedBranchId = activeBranchId || registeredBranchId || '';
  const staffQuery = useCustomerStaffLookup(
    preferredBranchId || resolvedBranchId || undefined,
    effectiveOrgId,
  );
  const staffList = staffQuery.data ?? [];
  const photoSource = useResolvedImageSource(profilePhotoUrl);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedDup({
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        phoneCountryCode: phoneCountryCode.trim() || '+1',
      });
    }, 350);
    return () => clearTimeout(t);
  }, [email, phoneNumber, phoneCountryCode]);

  const dupQuery = useDuplicateCheck(
    {
      ...debouncedDup,
      registeredBranchId: resolvedBranchId || undefined,
    },
    effectiveOrgId,
  );

  const exactMatches = dupQuery.data?.exactMatches ?? [];
  const fuzzyWarnings = dupQuery.data?.fuzzyPhoneWarnings ?? [];

  const handlePickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast({
          message: 'Media library permission is required to pick a photo',
          variant: 'error',
        });
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      setUploadingPhoto(true);
      const uploaded = await uploadMedia(
        {
          uri: asset.uri,
          name: asset.fileName || `customer-${Date.now()}.jpg`,
          type: asset.mimeType || 'image/jpeg',
        },
        'customers',
      );
      setProfilePhotoUrl(uploaded.url || uploaded.fileUrl);
      showToast({ message: 'Profile photo uploaded', variant: 'success' });
    } catch (err) {
      showToast({ message: normalizeApiError(err).message, variant: 'error' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async () => {
    setServerError('');
    const nextErrors: Record<string, string> = {};
    const cleanName = fullName.trim();
    const cleanPhone = phoneNumber.trim();
    const cleanEmail = email.trim();

    if (!cleanName) {
      nextErrors.fullName = 'Full name is required';
    } else if (cleanName.length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters';
    }

    if (!cleanPhone && !cleanEmail) {
      nextErrors.phoneNumber = 'Provide at least a phone number or email';
      nextErrors.email = 'Provide at least a phone number or email';
    }
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      nextErrors.email = 'Please enter a valid email address';
    }
    if (cleanPhone && !isValidPhone(cleanPhone)) {
      nextErrors.phoneNumber = 'Please enter a valid phone number';
    }

    if (exactMatches.length > 0) {
      setServerError(
        'Cannot create duplicate profile: an exact matching customer already exists.',
      );
      return;
    }

    if (fuzzyWarnings.length > 0 && !confirmFuzzyDuplicate) {
      nextErrors.confirmFuzzyDuplicate =
        'Confirm distinct customer before continuing';
    }

    if (addInitialAddress) {
      if (!addressLine1.trim()) {
        nextErrors.addressLine1 = 'Address line 1 is required';
      }
      if (!city.trim()) {
        nextErrors.city = 'City is required';
      }
      if (!/^[A-Za-z]{2}$/.test(countryCode.trim())) {
        nextErrors.countryCode = '2-letter ISO code required (e.g. IN, US)';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setServerError('Please review and fix the highlighted fields.');
      return;
    }

    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    try {
      const created = await createCustomer.mutateAsync({
        fullName: cleanName,
        email: cleanEmail || undefined,
        phoneCountryCode: phoneCountryCode.trim() || '+1',
        phoneNumber: cleanPhone || undefined,
        dateOfBirth: dateOfBirth ? toIsoDate(dateOfBirth) : undefined,
        gender: gender || undefined,
        profilePhotoUrl: profilePhotoUrl.trim() || undefined,
        registrationSource: registrationSource || 'walk_in',
        registeredBranchId: resolvedBranchId || undefined,
        preferredBranchId: preferredBranchId || resolvedBranchId || undefined,
        preferredStaffId: preferredStaffId || undefined,
        preferredCommunicationChannel,
        languagePreference: languagePreference.trim() || 'en',
        marketingOptIn,
        allergyNotes: allergyNotes.trim() || undefined,
        patchTestOnFile,
        tags: tags.length > 0 ? tags : undefined,
        confirmFuzzyDuplicate,
        ...(addInitialAddress
          ? {
              address: {
                addressType,
                addressLine1: addressLine1.trim(),
                addressLine2: addressLine2.trim() || undefined,
                city: city.trim(),
                state: stateVal.trim() || undefined,
                postalCode: postalCode.trim() || undefined,
                countryCode: countryCode.trim().toUpperCase(),
              },
            }
          : {}),
      });
      if (created?.id) {
        router.replace({
          pathname: '/(staff)/customers/[id]',
          params: { id: created.id },
        });
      } else {
        router.back();
      }
    } catch (err) {
      setServerError(normalizeApiError(err).message);
    }
  };

  return (
    <RoutePermissionGate
      title="New Customer"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
        ],
        requiredPermission: 'customers.create',
      }}
    >
      <SMSScreen
        scrollable
        padded={false}
        header={
          <AppHeader
            title="Register Customer"
            subtitle="Full profile, allergies, consent & primary address"
            onBackPress={() => router.back()}
          />
        }
      >

        <View style={styles.content}>
          {serverError ? (
            <View
              style={[
                styles.alertBox,
                {
                  backgroundColor: theme.colors.dangerSoft,
                  borderColor: theme.colors.danger,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
                {serverError}
              </Text>
            </View>
          ) : null}

          <SMSCard variant="elevated" style={styles.sectionCard}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
              1. Identity & Contact
            </Text>

            <View style={styles.photoRow}>
              <View
                style={[
                  styles.photoPreview,
                  {
                    backgroundColor: theme.colors.primarySoft,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.xl,
                  },
                ]}
              >
                {photoSource ? (
                  <Image
                    source={photoSource}
                    style={styles.photoImg}
                    contentFit="cover"
                  />
                ) : (
                  <User size={28} color={theme.colors.primary} />
                )}
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <SMSButton
                  title={
                    uploadingPhoto
                      ? 'Uploading...'
                      : profilePhotoUrl
                        ? 'Change Photo'
                        : 'Upload Profile Photo'
                  }
                  variant="outline"
                  size="sm"
                  loading={uploadingPhoto}
                  leftIcon={<Camera size={14} color={theme.colors.primary} />}
                  onPress={() => void handlePickPhoto()}
                />
                {profilePhotoUrl ? (
                  <SMSButton
                    title="Remove Photo"
                    variant="ghost"
                    size="sm"
                    onPress={() => setProfilePhotoUrl('')}
                  />
                ) : null}
              </View>
            </View>

            <SMSInput
              testID="create-customer-fullname"
              label="Full Name"
              required
              maxLength={150}
              placeholder="e.g. Ananya Sharma"
              value={fullName}
              error={errors.fullName}
              onChangeText={(text) => {
                setFullName(text);
                setErrors((p) => ({ ...p, fullName: undefined }));
              }}
            />

            <SMSInput
              testID="create-customer-email"
              label="Email Address"
              maxLength={150}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="client@example.com"
              value={email}
              error={errors.email}
              onChangeText={(text) => {
                setEmail(text);
                setErrors((p) => ({
                  ...p,
                  email: undefined,
                  phoneNumber: undefined,
                }));
              }}
            />

            <View style={styles.row}>
              <View style={{ width: 92 }}>
                <SMSInput
                  label="Code"
                  maxLength={8}
                  value={phoneCountryCode}
                  onChangeText={setPhoneCountryCode}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SMSInput
                  testID="create-customer-phone"
                  label="Phone Number"
                  maxLength={20}
                  keyboardType="phone-pad"
                  placeholder="9876543210"
                  value={phoneNumber}
                  error={errors.phoneNumber}
                  onChangeText={(text) => {
                    setPhoneNumber(text);
                    setConfirmFuzzyDuplicate(false);
                    setErrors((p) => ({
                      ...p,
                      phoneNumber: undefined,
                      email: undefined,
                    }));
                  }}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <SMSDatePicker
                  label="Date of Birth"
                  value={dateOfBirth}
                  maxDate={new Date()}
                  onChange={setDateOfBirth}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SMSDropdown
                  label="Gender"
                  value={gender}
                  onChange={setGender}
                  options={[
                    { value: '', label: 'Unspecified' },
                    { value: 'female', label: 'Female' },
                    { value: 'male', label: 'Male' },
                    { value: 'other', label: 'Other' },
                    { value: 'prefer_not_to_say', label: 'Prefer not to say' },
                  ]}
                />
              </View>
            </View>

            <SMSDropdown
              label="Registration Source"
              value={registrationSource}
              onChange={setRegistrationSource}
              options={[
                { value: 'walk_in', label: 'Walk-In' },
                { value: 'front_desk', label: 'Front Desk' },
                { value: 'referral', label: 'Referral' },
                { value: 'online_portal', label: 'Online Portal' },
                { value: 'mobile_app', label: 'Mobile App' },
                { value: 'import', label: 'Import' },
              ]}
            />

            {!activeBranchId && branches.length > 0 ? (
              <SMSDropdown
                label="Registered Branch"
                placeholder="Organization-wide (All Branches)"
                value={registeredBranchId}
                onChange={setRegisteredBranchId}
                options={[
                  { value: '', label: 'Organization-wide (All Branches)' },
                  ...branches.map((b) => ({ value: b.id, label: b.name })),
                ]}
              />
            ) : null}

            <SMSInput
              label="Initial Tags (Comma-Separated)"
              maxLength={200}
              placeholder="e.g. VIP, Bridal, Sensitive Scalp"
              value={tagsText}
              onChangeText={setTagsText}
            />

            {exactMatches.length > 0 ? (
              <View
                style={[
                  styles.alertBox,
                  {
                    backgroundColor: theme.colors.dangerSoft,
                    borderColor: theme.colors.danger,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={styles.rowGap}>
                  <AlertTriangle size={14} color={theme.colors.danger} />
                  <Text
                    style={{
                      color: theme.colors.danger,
                      fontWeight: '700',
                      fontSize: 12,
                    }}
                  >
                    Exact duplicate customer already exists
                  </Text>
                </View>
                {exactMatches.map((m) => (
                  <Pressable
                    key={m.id}
                    onPress={() =>
                      router.replace({
                        pathname: '/(staff)/customers/[id]',
                        params: { id: m.id },
                      })
                    }
                    style={[
                      styles.dupItem,
                      {
                        backgroundColor: theme.colors.surface,
                        borderColor: theme.colors.border,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        flex: 1,
                        color: theme.colors.textPrimary,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      {m.fullName} ({m.customerCode})
                    </Text>
                    <ExternalLink size={14} color={theme.colors.primary} />
                  </Pressable>
                ))}
              </View>
            ) : null}

            {exactMatches.length === 0 && fuzzyWarnings.length > 0 ? (
              <View
                style={[
                  styles.alertBox,
                  {
                    backgroundColor: theme.colors.warningSoft,
                    borderColor: theme.colors.warning,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={styles.rowGap}>
                  <AlertTriangle size={14} color={theme.colors.warning} />
                  <Text
                    style={{
                      color: theme.colors.warning,
                      fontWeight: '700',
                      fontSize: 12,
                    }}
                  >
                    Possible duplicate phone match detected
                  </Text>
                </View>
                <SMSSwitch
                  label="Confirm separate customer"
                  description="Create profile anyway after reviewing phone match."
                  value={confirmFuzzyDuplicate}
                  onValueChange={(v) => {
                    setConfirmFuzzyDuplicate(v);
                    setErrors((p) => ({
                      ...p,
                      confirmFuzzyDuplicate: undefined,
                    }));
                  }}
                />
                {errors.confirmFuzzyDuplicate ? (
                  <Text style={{ color: theme.colors.danger, fontSize: 11 }}>
                    {errors.confirmFuzzyDuplicate}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </SMSCard>

          <SMSCard variant="elevated" style={styles.sectionCard}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
              2. Preferences, Allergies & Consent
            </Text>

            {branches.length > 0 ? (
              <SMSDropdown
                label="Preferred Branch"
                placeholder="Any Branch"
                value={preferredBranchId}
                onChange={(val) => {
                  setPreferredBranchId(val);
                  setPreferredStaffId('');
                }}
                options={[
                  { value: '', label: 'Any Branch' },
                  ...branches.map((b) => ({ value: b.id, label: b.name })),
                ]}
              />
            ) : null}

            {staffList.length > 0 ? (
              <SMSDropdown
                label="Preferred Stylist"
                placeholder="No Preference"
                value={preferredStaffId}
                onChange={setPreferredStaffId}
                options={[
                  { value: '', label: 'No Preference' },
                  ...staffList.map((s) => ({ value: s.id, label: s.fullName })),
                ]}
              />
            ) : null}

            <SMSDropdown
              label="Preferred Notification Channel"
              value={preferredCommunicationChannel}
              onChange={(val) =>
                setPreferredCommunicationChannel(val as CommunicationChannel)
              }
              options={[
                { value: 'sms', label: 'SMS' },
                { value: 'email', label: 'Email' },
                { value: 'whatsapp', label: 'WhatsApp' },
                { value: 'push', label: 'Push Notification' },
                { value: 'none', label: 'None' },
              ]}
            />

            <SMSInput
              label="Language"
              maxLength={10}
              placeholder="en"
              value={languagePreference}
              onChangeText={setLanguagePreference}
            />

            <SMSTextarea
              label="Allergies & Chemical Sensitivity Warnings"
              maxLength={2000}
              placeholder="e.g. PPD hair dye allergy, sensitive scalp..."
              value={allergyNotes}
              onChangeText={setAllergyNotes}
            />

            <SMSSwitch
              label="Patch test recorded on file"
              description="Flag whether allergy sensitivity patch testing has been verified."
              value={patchTestOnFile}
              onValueChange={setPatchTestOnFile}
            />

            <SMSSwitch
              label="Marketing & Promotional Opt-In"
              description="Customer explicitly opted in to marketing messages."
              value={marketingOptIn}
              onValueChange={setMarketingOptIn}
            />
          </SMSCard>

          <SMSCard variant="elevated" style={styles.sectionCard}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
              3. Initial Primary Address (Optional)
            </Text>

            <SMSSwitch
              label="Include Primary Address Now"
              description="Add a billing, home, or doorstep service address."
              value={addInitialAddress}
              onValueChange={setAddInitialAddress}
            />

            {addInitialAddress ? (
              <View style={{ gap: 12 }}>
                <AddressAutocompleteField
                  countryCode={countryCode}
                  onSelectAddress={(picked) => {
                    if (picked.addressLine1) setAddressLine1(picked.addressLine1);
                    if (picked.addressLine2) setAddressLine2(picked.addressLine2);
                    if (picked.city) setCity(picked.city);
                    if (picked.state) setStateVal(picked.state);
                    if (picked.postalCode) setPostalCode(picked.postalCode);
                    if (picked.countryCode) setCountryCode(picked.countryCode);
                    setErrors((p) => ({
                      ...p,
                      addressLine1: undefined,
                      city: undefined,
                      countryCode: undefined,
                    }));
                  }}
                />

                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <SMSDropdown
                      label="Address Type"
                      value={addressType}
                      onChange={(val) => setAddressType(val as AddressType)}
                      options={[
                        { value: 'home', label: 'Home' },
                        { value: 'work', label: 'Work' },
                        { value: 'other', label: 'Other' },
                      ]}
                    />
                  </View>
                  <View style={{ width: 120 }}>
                    <SMSInput
                      label="Country (ISO-2)"
                      required
                      maxLength={2}
                      autoCapitalize="characters"
                      value={countryCode}
                      error={errors.countryCode}
                      onChangeText={(text) => {
                        setCountryCode(text.toUpperCase());
                        setErrors((p) => ({ ...p, countryCode: undefined }));
                      }}
                    />
                  </View>
                </View>

                <SMSInput
                  label="Address Line 1"
                  required
                  maxLength={200}
                  value={addressLine1}
                  error={errors.addressLine1}
                  onChangeText={(text) => {
                    setAddressLine1(text);
                    setErrors((p) => ({ ...p, addressLine1: undefined }));
                  }}
                />

                <SMSInput
                  label="Address Line 2"
                  maxLength={200}
                  value={addressLine2}
                  onChangeText={setAddressLine2}
                />

                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <SMSInput
                      label="City"
                      required
                      maxLength={80}
                      value={city}
                      error={errors.city}
                      onChangeText={(text) => {
                        setCity(text);
                        setErrors((p) => ({ ...p, city: undefined }));
                      }}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <SMSInput
                      label="State"
                      maxLength={80}
                      value={stateVal}
                      onChangeText={setStateVal}
                    />
                  </View>
                </View>

                <SMSInput
                  label="Postal Code"
                  maxLength={20}
                  value={postalCode}
                  onChangeText={setPostalCode}
                />
              </View>
            ) : null}
          </SMSCard>

          <SMSButton
            testID="create-customer-submit"
            title="Create Customer Profile"
            leftIcon={<Save size={16} color="#FFFFFF" />}
            loading={createCustomer.isPending}
            onPress={() => void handleSubmit()}
            fullWidth
          />
        </View>
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  sectionCard: { gap: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photoPreview: {
    width: 68,
    height: 68,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoImg: { width: '100%', height: '100%' },
  row: { flexDirection: 'row', gap: 10 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  alertBox: { borderWidth: 1, padding: 12, gap: 8 },
  dupItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderWidth: 1,
  },
});
