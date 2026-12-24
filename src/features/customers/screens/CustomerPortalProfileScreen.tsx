import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import {
  Camera,
  Edit,
  Link as LinkIcon,
  MapPin,
  Package,
  Palette,
  Plus,
  Save,
  Star,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import {
  useAuth,
  usePermission,
  useTheme,
  useToast,
} from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { uploadMedia } from '@/lib/media/mediaService';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import { SMSEmptyState, SMSErrorState } from '@/components/feedback';
import {
  SMSAvatar,
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
  SMSInput,
  SMSModal,
  SMSSkeletonCard,
  SMSSwitch,
  SMSTabs,
} from '@/components/ui';
import { AddressAutocompleteField } from '../components/AddressAutocompleteField';
import { CustomerFavoritesTab } from '../components/CustomerFavoritesTab';
import { CustomerTimelineTab } from '../components/CustomerTimelineTab';
import { PortalCustomerOnlyGate } from '../components/PortalCustomerOnlyGate';
import { usePortalCrm, usePortalProfile } from '../hooks/useCustomers';
import type {
  AddressType,
  CommunicationChannel,
  CustomerAddressRecord,
  CustomerBranchRef,
  CustomerRecord,
} from '../types';
import { formatMoney, isValidPhone } from '../utils/customerHelpers';

type PortalTab = 'profile' | 'timeline' | 'favorites';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIsoDate(iso?: string | null): Date | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function PortalProfileForm({
  profile,
  branches,
  updateProfile,
}: {
  profile: CustomerRecord;
  branches: CustomerBranchRef[];
  updateProfile: ReturnType<typeof usePortalProfile>['updateProfile'];
}) {
  const theme = useSmsTheme();
  const prefs = profile.customerPreferences ?? {};

  const [fullName, setFullName] = useState(profile.fullName || '');
  const [phoneCode, setPhoneCode] = useState(profile.phoneCountryCode || '+1');
  const [phoneNumber, setPhoneNumber] = useState(profile.phoneNumber || '');
  const [dateOfBirth, setDateOfBirth] = useState<Date | null>(
    parseIsoDate(profile.dateOfBirth),
  );
  const [gender, setGender] = useState(profile.gender || '');
  const [preferredBranchId, setPreferredBranchId] = useState(
    prefs.preferredBranchId || '',
  );
  const [preferredChannel, setPreferredChannel] =
    useState<CommunicationChannel>(
      (prefs.preferredCommunicationChannel as CommunicationChannel) || 'sms',
    );
  const [marketingOptIn, setMarketingOptIn] = useState(
    Boolean(prefs.marketingOptIn),
  );
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [serverErr, setServerErr] = useState('');

  const handleSaveProfile = async () => {
    setServerErr('');
    const nextErr: Record<string, string> = {};
    const cleanName = fullName.trim();
    const cleanPhone = phoneNumber.trim();

    if (!cleanName || cleanName.length < 2) {
      nextErr.fullName = 'Full name must be at least 2 characters';
    }
    if (cleanPhone && !isValidPhone(cleanPhone)) {
      nextErr.phoneNumber = 'Please enter a valid phone number';
    }
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }

    try {
      await updateProfile.mutateAsync({
        fullName: cleanName,
        phoneCountryCode: phoneCode.trim() || '+1',
        phoneNumber: cleanPhone || null,
        dateOfBirth: dateOfBirth ? toIsoDate(dateOfBirth) : null,
        gender: gender || null,
        preferredBranchId: preferredBranchId || null,
        preferredCommunicationChannel: preferredChannel,
        languagePreference: prefs.languagePreference || 'en',
        marketingOptIn,
      });
    } catch (err) {
      setServerErr(normalizeApiError(err).message);
    }
  };

  return (
    <SMSCard variant="elevated" style={{ gap: 12 }}>
      <Text
        style={{
          color: theme.colors.textPrimary,
          fontWeight: '700',
          fontSize: 15,
        }}
      >
        Personal Information & Consent
      </Text>

      {serverErr ? (
        <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
          {serverErr}
        </Text>
      ) : null}

      <SMSInput
        testID="portal-profile-fullname"
        label="Full Name"
        required
        maxLength={150}
        value={fullName}
        error={errors.fullName}
        onChangeText={(t) => {
          setFullName(t);
          setErrors((p) => ({ ...p, fullName: undefined }));
        }}
      />

      <View style={styles.row}>
        <View style={{ width: 90 }}>
          <SMSInput
            label="Code"
            maxLength={8}
            value={phoneCode}
            onChangeText={setPhoneCode}
          />
        </View>
        <View style={{ flex: 1 }}>
          <SMSInput
            label="Phone Number"
            maxLength={20}
            keyboardType="phone-pad"
            value={phoneNumber}
            error={errors.phoneNumber}
            onChangeText={(t) => {
              setPhoneNumber(t);
              setErrors((p) => ({ ...p, phoneNumber: undefined }));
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

      {branches.length > 0 ? (
        <SMSDropdown
          label="Preferred Salon Branch"
          value={preferredBranchId}
          onChange={setPreferredBranchId}
          options={[
            { value: '', label: 'Any Branch' },
            ...branches.map((b) => ({ value: b.id, label: b.name })),
          ]}
        />
      ) : null}

      <SMSDropdown
        label="Preferred Notification Channel"
        value={preferredChannel}
        onChange={(v) => setPreferredChannel(v as CommunicationChannel)}
        options={[
          { value: 'sms', label: 'SMS' },
          { value: 'email', label: 'Email' },
          { value: 'whatsapp', label: 'WhatsApp' },
          { value: 'push', label: 'Push Notification' },
          { value: 'none', label: 'None' },
        ]}
      />

      <SMSSwitch
        label="Promotional Offers & Newsletters"
        description="Receive seasonal promotions, loyalty updates, and exclusive offers."
        value={marketingOptIn}
        onValueChange={setMarketingOptIn}
      />

      <SMSButton
        testID="portal-profile-save-button"
        title="Save Profile Changes"
        leftIcon={<Save size={15} color="#FFFFFF" />}
        loading={updateProfile.isPending}
        onPress={() => void handleSaveProfile()}
        fullWidth
      />
    </SMSCard>
  );
}

export function CustomerPortalProfileScreen() {
  const theme = useSmsTheme();
  const router = useRouter();
  const { showToast } = useToast();
  const { user, logout } = useAuth();
  const { can } = usePermission();
  const { themeMode, toggleThemeMode, openThemeModal } = useTheme();

  const {
    profileQuery,
    updateProfile,
    addAddress,
    updateAddress,
    removeAddress,
  } = usePortalProfile();
  const profile = profileQuery.data?.profile;
  const branches = profileQuery.data?.branches ?? [];
  const portalCrm = usePortalCrm(Boolean(profile), user?.organizationId);

  const [portalTab, setPortalTab] = useState<PortalTab>('profile');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [editingAddr, setEditingAddr] =
    useState<CustomerAddressRecord | null>(null);
  const [addrType, setAddrType] = useState<AddressType>('home');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrLine2, setAddrLine2] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrCountry, setAddrCountry] = useState('IN');
  const [addrPrimary, setAddrPrimary] = useState(false);
  const [addrErrors, setAddrErrors] = useState<Record<string, string | undefined>>({});
  const [addrDeleteTarget, setAddrDeleteTarget] =
    useState<CustomerAddressRecord | null>(null);

  const handlePickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast({ message: 'Media library permission required', variant: 'error' });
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
          name: asset.fileName || `portal-customer-${Date.now()}.jpg`,
          type: asset.mimeType || 'image/jpeg',
        },
        'customers',
      );
      await updateProfile.mutateAsync({
        profilePhotoUrl: uploaded.url || uploaded.fileUrl || null,
      });
    } catch (err) {
      showToast({ message: normalizeApiError(err).message, variant: 'error' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const openAddrModal = (addr: CustomerAddressRecord | null) => {
    setEditingAddr(addr);
    setAddrType(addr?.addressType || 'home');
    setAddrLine1(addr?.addressLine1 || '');
    setAddrLine2(addr?.addressLine2 || '');
    setAddrCity(addr?.city || '');
    setAddrState(addr?.state || '');
    setAddrPostal(addr?.postalCode || '');
    setAddrCountry(addr?.countryCode || 'IN');
    setAddrPrimary(
      addr
        ? Boolean(addr.isPrimary)
        : (profile?.customerAddresses?.length ?? 0) === 0,
    );
    setAddrErrors({});
    setAddrModalOpen(true);
  };

  const handleSaveAddr = async () => {
    const nextErr: Record<string, string> = {};
    if (!addrLine1.trim()) nextErr.addressLine1 = 'Address Line 1 is required';
    if (!addrCity.trim()) nextErr.city = 'City is required';
    if (!/^[A-Za-z]{2}$/.test(addrCountry.trim())) {
      nextErr.countryCode = '2-letter ISO code required';
    }
    if (Object.keys(nextErr).length > 0) {
      setAddrErrors(nextErr);
      return;
    }

    const payload = {
      addressType: addrType,
      addressLine1: addrLine1.trim(),
      addressLine2: addrLine2.trim() || null,
      city: addrCity.trim(),
      state: addrState.trim() || null,
      postalCode: addrPostal.trim() || null,
      countryCode: addrCountry.trim().toUpperCase(),
      isPrimary: addrPrimary,
    };

    if (editingAddr) {
      await updateAddress.mutateAsync({
        addressId: editingAddr.id,
        payload,
      });
    } else {
      await addAddress.mutateAsync(payload);
    }
    setAddrModalOpen(false);
  };

  const normalizedErr = profileQuery.error
    ? normalizeApiError(profileQuery.error)
    : null;
  const isUnlinked = normalizedErr?.code === 'PORTAL_CUSTOMER_NOT_LINKED';
  const addresses = profile?.customerAddresses ?? [];

  return (
    <PortalCustomerOnlyGate title="My Profile">
      <SMSScreen
        scrollable
        padded={false}
        header={
          <AppHeader
            title="My Customer Profile"
            subtitle={profile?.email || user?.email || 'Salon Portal'}
            rightAction={
              <SMSButton
                title="Packages"
                size="sm"
                variant="secondary"
                leftIcon={<Package size={13} color={theme.colors.primary} />}
                onPress={() => router.push('/(customer)/packages' as never)}
              />
            }
          />
        }
      >

        <View style={styles.content}>
          {profileQuery.isLoading ? (
            <>
              <SMSSkeletonCard />
              <SMSSkeletonCard />
            </>
          ) : profileQuery.isError ? (
            isUnlinked ? (
              <SMSCard variant="elevated">
                <SMSEmptyState
                  icon={<LinkIcon size={28} color={theme.colors.primary} />}
                  title="Link Your Existing Salon Profile"
                  description="Your login is not linked to an existing CRM customer profile yet. Verify ownership via OTP on My Packages or ask the salon front desk to assist."
                  actionLabel="Go to My Packages & Link Account"
                  onAction={() => router.push('/(customer)/packages' as never)}
                />
              </SMSCard>
            ) : (
              <SMSErrorState
                title="Unable to load your profile"
                message={normalizedErr?.message || 'Error loading portal profile.'}
                retryLabel="Retry"
                onRetry={() => void profileQuery.refetch()}
              />
            )
          ) : profile ? (
            <>
              <SMSCard variant="elevated" style={{ gap: 12 }}>
                <View style={styles.heroRow}>
                  <SMSAvatar
                    name={profile.fullName}
                    uri={profile.profilePhotoUrl}
                    size="lg"
                    goldRing
                  />
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={styles.rowWrap}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: 18,
                          fontWeight: '800',
                        }}
                      >
                        {profile.fullName}
                      </Text>
                      <SMSBadge
                        label={profile.customerCode}
                        variant="neutral"
                        size="sm"
                      />
                    </View>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                      {profile.email}
                    </Text>
                    <SMSButton
                      title={
                        uploadingPhoto ? 'Uploading...' : 'Update Profile Photo'
                      }
                      size="sm"
                      variant="outline"
                      loading={uploadingPhoto}
                      leftIcon={<Camera size={13} color={theme.colors.primary} />}
                      onPress={() => void handlePickPhoto()}
                    />
                  </View>
                </View>

                {portalCrm.summaryQuery.data ? (
                  <View style={styles.summaryRow}>
                    <SMSBadge
                      label={`Packages: ${portalCrm.summaryQuery.data.activePackagesCount ?? 0}`}
                      variant="primary"
                      size="sm"
                    />
                    <SMSBadge
                      label={`Favorites: ${portalCrm.summaryQuery.data.favoritesCount ?? 0}`}
                      variant="gold"
                      size="sm"
                    />
                    <SMSBadge
                      label={`Spend: ${formatMoney(
                        portalCrm.summaryQuery.data.totalSpendAmount ?? 0,
                        portalCrm.summaryQuery.data.currencyCode || 'INR',
                        portalCrm.summaryQuery.data.currencyDecimalPlaces === 0
                          ? 0
                          : 2,
                      )}`}
                      variant="success"
                      size="sm"
                    />
                  </View>
                ) : null}

                <SMSTabs<PortalTab>
                  activeKey={portalTab}
                  onChange={setPortalTab}
                  items={[
                    { key: 'profile', label: 'Profile & Addresses' },
                    { key: 'timeline', label: 'Timeline' },
                    { key: 'favorites', label: 'Favorites' },
                  ]}
                />
              </SMSCard>

              {portalTab === 'timeline' ? (
                <CustomerTimelineTab
                  mode="portal"
                  orgId={user?.organizationId}
                />
              ) : null}

              {portalTab === 'favorites' ? (
                <CustomerFavoritesTab
                  mode="portal"
                  orgId={user?.organizationId}
                  canManage={can('customer_crm.customer_update')}
                />
              ) : null}

              {portalTab === 'profile' ? (
                <>
                  <PortalProfileForm
                    key={`${profile.id}-${String(profile.customerPreferences?.marketingOptIn)}`}
                    profile={profile}
                    branches={branches}
                    updateProfile={updateProfile}
                  />

                  <SMSCard variant="elevated" style={{ gap: 12 }}>
                    <View style={styles.between}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontWeight: '700',
                          fontSize: 15,
                        }}
                      >
                        My Saved Addresses ({addresses.length})
                      </Text>
                      <SMSButton
                        title="Add"
                        size="sm"
                        leftIcon={<Plus size={14} color="#FFFFFF" />}
                        onPress={() => openAddrModal(null)}
                      />
                    </View>

                    {addresses.length === 0 ? (
                      <SMSEmptyState
                        icon={<MapPin size={22} color={theme.colors.textMuted} />}
                        title="No addresses saved yet"
                        description="Save your home or work address for faster doorstep or branch service."
                      />
                    ) : (
                      addresses.map((addr) => (
                        <SMSCard
                          key={addr.id}
                          variant="outlined"
                          style={{ gap: 6 }}
                        >
                          <View style={styles.rowWrap}>
                            <SMSBadge
                              label={addr.addressType.toUpperCase()}
                              variant="neutral"
                              size="sm"
                            />
                            {addr.isPrimary ? (
                              <View style={styles.rowGap}>
                                <Star size={12} color={theme.colors.success} />
                                <SMSBadge
                                  label="Primary"
                                  variant="success"
                                  size="sm"
                                />
                              </View>
                            ) : null}
                          </View>
                          <Text
                            style={{
                              color: theme.colors.textPrimary,
                              fontWeight: '700',
                              fontSize: 13,
                            }}
                          >
                            {addr.addressLine1}
                          </Text>
                          {addr.addressLine2 ? (
                            <Text
                              style={{
                                color: theme.colors.textMuted,
                                fontSize: 12,
                              }}
                            >
                              {addr.addressLine2}
                            </Text>
                          ) : null}
                          <Text
                            style={{
                              color: theme.colors.textMuted,
                              fontSize: 12,
                            }}
                          >
                            {[
                              addr.city,
                              addr.state,
                              addr.postalCode,
                              addr.countryCode,
                            ]
                              .filter(Boolean)
                              .join(', ')}
                          </Text>
                          <View style={styles.addrActions}>
                            <SMSButton
                              title="Edit"
                              size="sm"
                              variant="outline"
                              leftIcon={
                                <Edit size={12} color={theme.colors.primary} />
                              }
                              onPress={() => openAddrModal(addr)}
                            />
                            <SMSIconButton
                              accessibilityLabel="Delete address"
                              icon={
                                <Trash2 size={16} color={theme.colors.danger} />
                              }
                              onPress={() => setAddrDeleteTarget(addr)}
                            />
                          </View>
                        </SMSCard>
                      ))
                    )}
                  </SMSCard>
                </>
              ) : null}
            </>
          ) : null}

          <SMSCard variant="elevated" style={{ gap: 12 }}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontWeight: '700',
                fontSize: 15,
              }}
            >
              App Appearance & Session
            </Text>
            <SMSSwitch
              label="Dark Mode (Obsidian)"
              description="Switch between light salon and obsidian dark themes"
              value={themeMode === 'dark'}
              onValueChange={toggleThemeMode}
            />
            <SMSButton
              testID="customer-customize-theme-btn"
              title="Customize App Theme"
              variant="secondary"
              leftIcon={<Palette size={16} color={theme.colors.primary} />}
              onPress={openThemeModal}
              fullWidth
            />
            <SMSButton
              title="Sign Out"
              variant="danger"
              onPress={() =>
                void logout().then(() => router.replace('/(auth)/login'))
              }
              fullWidth
            />
          </SMSCard>
        </View>

        <SMSModal
          visible={addrModalOpen}
          onClose={() => setAddrModalOpen(false)}
          title={editingAddr ? 'Edit Saved Address' : 'Add Saved Address'}
          footer={
            <View style={styles.modalFooter}>
              <SMSButton
                title="Cancel"
                variant="outline"
                onPress={() => setAddrModalOpen(false)}
                style={styles.modalBtn}
              />
              <SMSButton
                title="Save Address"
                loading={addAddress.isPending || updateAddress.isPending}
                onPress={() => void handleSaveAddr()}
                style={styles.modalBtn}
              />
            </View>
          }
        >
          <View style={{ gap: 12 }}>
            <AddressAutocompleteField
              countryCode={addrCountry}
              onSelectAddress={(picked) => {
                if (picked.addressLine1) setAddrLine1(picked.addressLine1);
                if (picked.addressLine2) setAddrLine2(picked.addressLine2);
                if (picked.city) setAddrCity(picked.city);
                if (picked.state) setAddrState(picked.state);
                if (picked.postalCode) setAddrPostal(picked.postalCode);
                if (picked.countryCode) setAddrCountry(picked.countryCode);
                setAddrErrors({});
              }}
            />
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <SMSDropdown
                  label="Type"
                  value={addrType}
                  onChange={(v) => setAddrType(v as AddressType)}
                  options={[
                    { value: 'home', label: 'Home' },
                    { value: 'work', label: 'Work' },
                    { value: 'other', label: 'Other' },
                  ]}
                />
              </View>
              <View style={{ width: 110 }}>
                <SMSInput
                  label="Country"
                  required
                  maxLength={2}
                  autoCapitalize="characters"
                  value={addrCountry}
                  error={addrErrors.countryCode}
                  onChangeText={(t) => {
                    setAddrCountry(t.toUpperCase());
                    setAddrErrors((p) => ({ ...p, countryCode: undefined }));
                  }}
                />
              </View>
            </View>
            <SMSInput
              label="Address Line 1"
              required
              maxLength={200}
              value={addrLine1}
              error={addrErrors.addressLine1}
              onChangeText={(t) => {
                setAddrLine1(t);
                setAddrErrors((p) => ({ ...p, addressLine1: undefined }));
              }}
            />
            <SMSInput
              label="Address Line 2"
              maxLength={200}
              value={addrLine2}
              onChangeText={setAddrLine2}
            />
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <SMSInput
                  label="City"
                  required
                  maxLength={80}
                  value={addrCity}
                  error={addrErrors.city}
                  onChangeText={(t) => {
                    setAddrCity(t);
                    setAddrErrors((p) => ({ ...p, city: undefined }));
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SMSInput
                  label="State"
                  maxLength={80}
                  value={addrState}
                  onChangeText={setAddrState}
                />
              </View>
            </View>
            <SMSInput
              label="Postal Code"
              maxLength={20}
              value={addrPostal}
              onChangeText={setAddrPostal}
            />
            <SMSSwitch
              label="Make primary address"
              value={addrPrimary}
              onValueChange={setAddrPrimary}
            />
          </View>
        </SMSModal>

        <SMSConfirmationDialog
          visible={Boolean(addrDeleteTarget)}
          onCancel={() => setAddrDeleteTarget(null)}
          onConfirm={() => {
            if (!addrDeleteTarget) return;
            void removeAddress
              .mutateAsync(addrDeleteTarget.id)
              .then(() => setAddrDeleteTarget(null));
          }}
          title="Remove Saved Address?"
          message={`Delete "${addrDeleteTarget?.addressLine1 ?? ''}" from your saved addresses?`}
          confirmLabel="Delete Address"
          destructive
          loading={removeAddress.isPending}
        />
      </SMSScreen>
    </PortalCustomerOnlyGate>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  row: { flexDirection: 'row', gap: 10 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  addrActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  modalFooter: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1 },
});
