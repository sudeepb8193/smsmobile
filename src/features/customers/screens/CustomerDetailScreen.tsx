import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Edit,
  ExternalLink,
  GitMerge,
  Lock,
  Mail,
  MapPin,
  MessageSquarePlus,
  Phone,
  Plus,
  Save,
  ShieldAlert,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import {
  useAuth,
  useBranch,
  usePermission,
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
  SMSTextarea,
} from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import { CustomerPackagesSection } from '@/features/service-packages';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { AddressAutocompleteField } from '../components/AddressAutocompleteField';
import { CustomerFavoritesTab } from '../components/CustomerFavoritesTab';
import { CustomerLtvStrip } from '../components/CustomerLtvStrip';
import { CustomerTimelineTab } from '../components/CustomerTimelineTab';
import {
  useCustomerBranchesLookup,
  useCustomerDetail,
  useCustomerMutations,
  useCustomerNotes,
  useCustomerStaffLookup,
  useCustomerTagSuggestions,
} from '../hooks/useCustomers';
import type {
  AddressType,
  CommunicationChannel,
  CustomerAddressRecord,
  CustomerBranchRef,
  CustomerRecord,
  NoteVisibility,
} from '../types';
import {
  TAG_PALETTE,
  getSourceLabel,
  getStatusBadgeMeta,
  isValidEmail,
  isValidPhone,
} from '../utils/customerHelpers';

type DetailTab =
  | 'overview'
  | 'timeline'
  | 'favorites'
  | 'addresses'
  | 'preferences'
  | 'notes';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatGender(val?: string | null): string {
  switch (val) {
    case 'female':
      return 'Female';
    case 'male':
      return 'Male';
    case 'other':
      return 'Other';
    case 'prefer_not_to_say':
      return 'Prefer not to say';
    default:
      return 'Unspecified';
  }
}

function DetailInfoRow({
  label,
  value,
  badge,
}: {
  label: string;
  value: string;
  badge?: React.ReactNode;
}) {
  const theme = useSmsTheme();
  return (
    <View
      style={[
        styles.detailRow,
        { borderBottomColor: theme.colors.border },
      ]}
    >
      <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
        {label}
      </Text>
      <View style={styles.detailRowRight}>
        {badge}
        <Text
          numberOfLines={2}
          style={{
            color: theme.colors.textPrimary,
            fontSize: 12,
            fontWeight: '600',
            textAlign: 'right',
          }}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

function parseIsoDate(iso?: string | null): Date | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function CustomerPreferencesForm({
  customer,
  branches,
  staffList,
  canEdit,
  updatePreferences,
}: {
  customer: CustomerRecord;
  branches: CustomerBranchRef[];
  staffList: { id: string; fullName: string }[];
  canEdit: boolean;
  updatePreferences: ReturnType<typeof useCustomerMutations>['updatePreferences'];
}) {
  const theme = useSmsTheme();
  const prefs = customer.customerPreferences ?? {};

  const [preferredBranchId, setPreferredBranchId] = useState(
    prefs.preferredBranchId || '',
  );
  const [preferredStaffId, setPreferredStaffId] = useState(
    prefs.preferredStaffId || '',
  );
  const [preferredCommunicationChannel, setPreferredCommunicationChannel] =
    useState<CommunicationChannel>(
      (prefs.preferredCommunicationChannel as CommunicationChannel) || 'sms',
    );
  const [languagePreference, setLanguagePreference] = useState(
    prefs.languagePreference || 'en',
  );
  const [marketingOptIn, setMarketingOptIn] = useState(
    Boolean(prefs.marketingOptIn),
  );
  const [allergyNotes, setAllergyNotes] = useState(prefs.allergyNotes || '');
  const [patchTestOnFile, setPatchTestOnFile] = useState(
    Boolean(prefs.patchTestOnFile),
  );

  const handleSave = async () => {
    await updatePreferences.mutateAsync({
      id: customer.id,
      payload: {
        preferredBranchId: preferredBranchId || null,
        preferredStaffId: preferredStaffId || null,
        preferredCommunicationChannel,
        languagePreference: languagePreference.trim() || 'en',
        marketingOptIn,
        allergyNotes: allergyNotes.trim() || null,
        patchTestOnFile,
      },
    });
  };

  return (
    <SMSCard variant="elevated" style={{ gap: 12 }}>
      <Text style={{ color: theme.colors.textPrimary, fontWeight: '700', fontSize: 15 }}>
        Service Preferences, Safety & Marketing Consent
      </Text>

      <SMSDropdown
        label="Preferred Branch"
        disabled={!canEdit}
        value={preferredBranchId}
        onChange={setPreferredBranchId}
        options={[
          { value: '', label: 'Any Branch' },
          ...branches.map((b) => ({ value: b.id, label: b.name })),
        ]}
      />

      <SMSDropdown
        label="Preferred Stylist / Staff"
        disabled={!canEdit}
        value={preferredStaffId}
        onChange={setPreferredStaffId}
        options={[
          { value: '', label: 'No Stylist Preference' },
          ...staffList.map((s) => ({ value: s.id, label: s.fullName })),
        ]}
      />

      <SMSDropdown
        label="Preferred Notification Channel"
        disabled={!canEdit}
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
        label="Language Preference"
        editable={canEdit}
        maxLength={10}
        value={languagePreference}
        onChangeText={setLanguagePreference}
      />

      <SMSSwitch
        label="Marketing & Promotional Opt-In"
        description={
          marketingOptIn
            ? `Opted In (${prefs.marketingOptInSource || 'staff'})`
            : 'Opted Out — blocked from promotional outreach.'
        }
        disabled={!canEdit}
        value={marketingOptIn}
        onValueChange={setMarketingOptIn}
      />

      <SMSSwitch
        label="Patch Test Recorded on File"
        description="Flag whether allergy sensitivity patch testing has been verified."
        disabled={!canEdit}
        value={patchTestOnFile}
        onValueChange={setPatchTestOnFile}
      />

      <SMSTextarea
        label="Allergy & Chemical Sensitivity Notes"
        editable={canEdit}
        maxLength={2000}
        placeholder="e.g. PPD allergy, ammonia sensitivity, skin conditions..."
        value={allergyNotes}
        onChangeText={setAllergyNotes}
      />

      {canEdit ? (
        <SMSButton
          title="Save Preferences & Safety Profile"
          leftIcon={<Save size={15} color="#FFFFFF" />}
          loading={updatePreferences.isPending}
          onPress={() => void handleSave()}
          fullWidth
        />
      ) : null}
    </SMSCard>
  );
}

export function CustomerDetailScreen() {
  const theme = useSmsTheme();
  const router = useRouter();
  const { showToast } = useToast();
  const { id: customerId } = useLocalSearchParams<{ id: string }>();
  const { user, role } = useAuth();
  const { can } = usePermission();
  const { selectedOrganization } = useBranch();

  const normRole = String(role ?? user?.roleSlug ?? '')
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  const isSuperAdmin = normRole === 'SUPER_ADMIN';
  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? user?.organizationId ?? null
    : user?.organizationId ?? null;

  const canEdit = can('customers.update');
  const canDelete = can('customers.delete');
  const canMerge = can('customers.merge');
  const canBlock = can('customers.block');
  const canViewManagerNotes =
    can('customers.notes_manager_view') ||
    ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'].includes(normRole);
  const canViewMetrics =
    can('customer_crm.metrics_view') &&
    !['SERVICE_STAFF', 'INVENTORY_MANAGER'].includes(normRole);
  const canReconcileMetrics = can('customer_crm.metrics_reconcile');
  const canManageCrm = can('customer_crm.customer_update');

  const [activeTab, setActiveTab] = useState<DetailTab>('overview');

  const detailQuery = useCustomerDetail(customerId, effectiveOrgId);
  const customer = detailQuery.data;

  const notesQuery = useCustomerNotes(
    customerId,
    { page: 1, limit: 30 },
    effectiveOrgId,
    { enabled: Boolean(customerId && activeTab === 'notes') },
  );
  const branchesQuery = useCustomerBranchesLookup(effectiveOrgId);
  const staffQuery = useCustomerStaffLookup(
    customer?.registeredBranchId,
    effectiveOrgId,
  );
  const tagSuggestionsQuery = useCustomerTagSuggestions('', effectiveOrgId, {
    enabled: Boolean(canEdit && customerId),
  });

  const mutations = useCustomerMutations(effectiveOrgId);

  // Edit profile modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editPhoneCode, setEditPhoneCode] = useState('+1');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editDob, setEditDob] = useState<Date | null>(null);
  const [editGender, setEditGender] = useState('');
  const [editBranchId, setEditBranchId] = useState('');
  const [editPhotoUrl, setEditPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [editErrors, setEditErrors] = useState<Record<string, string | undefined>>({});
  const [editServerErr, setEditServerErr] = useState('');

  // Status modal
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusVal, setStatusVal] = useState('active');
  const [statusReason, setStatusReason] = useState('');

  // Address modal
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

  // Notes & Tags
  const [noteText, setNoteText] = useState('');
  const [noteError, setNoteError] = useState('');
  const [noteVisibility, setNoteVisibility] =
    useState<NoteVisibility>('all_staff');
  const [tagComposerOpen, setTagComposerOpen] = useState(false);
  const [tagName, setTagName] = useState('');
  const [tagColor, setTagColor] = useState<string>(TAG_PALETTE[0]);

  // Verification modals
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailToken, setEmailToken] = useState('');
  const [devEmailToken, setDevEmailToken] = useState('');
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState('');
  const [devPhoneOtp, setDevPhoneOtp] = useState('');

  // Archive confirm
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);

  const openEditModal = () => {
    if (!customer) return;
    setEditFullName(customer.fullName || '');
    setEditPhoneCode(customer.phoneCountryCode || '+1');
    setEditPhone(customer.phoneNumber || '');
    setEditEmail(customer.email || '');
    setEditDob(parseIsoDate(customer.dateOfBirth));
    setEditGender(customer.gender || '');
    setEditBranchId(customer.registeredBranchId || '');
    setEditPhotoUrl(customer.profilePhotoUrl || '');
    setEditErrors({});
    setEditServerErr('');
    setEditModalOpen(true);
  };

  const handlePickEditPhoto = async () => {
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
          name: asset.fileName || `customer-${Date.now()}.jpg`,
          type: asset.mimeType || 'image/jpeg',
        },
        'customers',
      );
      setEditPhotoUrl(uploaded.url || uploaded.fileUrl);
    } catch (err) {
      showToast({ message: normalizeApiError(err).message, variant: 'error' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!customer) return;
    setEditServerErr('');
    const nextErr: Record<string, string> = {};
    if (!editFullName.trim() || editFullName.trim().length < 2) {
      nextErr.fullName = 'Full name must be at least 2 characters';
    }
    if (editEmail.trim() && !isValidEmail(editEmail.trim())) {
      nextErr.email = 'Please enter a valid email address';
    }
    if (editPhone.trim() && !isValidPhone(editPhone.trim())) {
      nextErr.phoneNumber = 'Please enter a valid phone number';
    }
    if (Object.keys(nextErr).length > 0) {
      setEditErrors(nextErr);
      return;
    }

    try {
      await mutations.updateCustomer.mutateAsync({
        id: customer.id,
        payload: {
          fullName: editFullName.trim(),
          phoneCountryCode: editPhoneCode.trim() || '+1',
          phoneNumber: editPhone.trim() || null,
          email: editEmail.trim() || null,
          dateOfBirth: editDob ? toIsoDate(editDob) : null,
          gender: editGender || null,
          registeredBranchId: editBranchId || null,
          profilePhotoUrl: editPhotoUrl || null,
        },
      });
      setEditModalOpen(false);
    } catch (err) {
      setEditServerErr(normalizeApiError(err).message);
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
        : (customer?.customerAddresses?.length ?? 0) === 0,
    );
    setAddrErrors({});
    setAddrModalOpen(true);
  };

  const handleSaveAddress = async () => {
    if (!customer) return;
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
      await mutations.updateAddress.mutateAsync({
        id: customer.id,
        addressId: editingAddr.id,
        payload,
      });
    } else {
      await mutations.addAddress.mutateAsync({
        id: customer.id,
        payload,
      });
    }
    setAddrModalOpen(false);
  };

  const handleAddNote = async () => {
    if (!customer) return;
    if (!noteText.trim()) {
      setNoteError('Note text is required');
      return;
    }
    await mutations.addNote.mutateAsync({
      id: customer.id,
      payload: {
        noteText: noteText.trim(),
        visibility: noteVisibility,
      },
    });
    setNoteText('');
    setNoteError('');
  };

  const handleAddTag = async () => {
    if (!customer || !tagName.trim()) return;
    await mutations.assignTag.mutateAsync({
      id: customer.id,
      payload: { tagName: tagName.trim(), tagColor },
    });
    setTagName('');
    setTagComposerOpen(false);
  };

  const branches = branchesQuery.data ?? [];
  const staffList = staffQuery.data ?? [];
  const tagSuggestions = tagSuggestionsQuery.data ?? [];

  const statusMeta = getStatusBadgeMeta(customer?.status);
  const allergyText = customer?.customerPreferences?.allergyNotes;
  const addresses = customer?.customerAddresses ?? [];
  const notes =
    (notesQuery.data?.items?.length
      ? notesQuery.data.items
      : customer?.customerNotes) ?? [];
  const directTags = customer?.customerTags ?? [];
  const legacyTags = (customer?.customerTagAssignments ?? []).map((a) => ({
    id: a.tag?.id || a.tagId || a.id,
    tagName: a.tag?.tagName || a.tag?.name || '',
    tagColor: a.tag?.tagColor || a.tag?.colorHex || null,
  }));
  const assignedTags = directTags.length > 0 ? directTags : legacyTags;
  const canViewNotes =
    customer?.permissions?.canViewNotes !== false && can('customers.view');
  const canCreateManagerNote =
    canViewManagerNotes &&
    customer?.permissions?.canCreateManagersOnlyNotes !== false;

  const statusOptions = [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
    ...(canBlock
      ? [
          { value: 'blocked', label: 'Blocked' },
          { value: 'do_not_contact', label: 'Do Not Contact' },
        ]
      : []),
  ];

  return (
    <RoutePermissionGate
      title="Customer Profile"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
          OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
          OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
          OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
        ],
        requiredPermission: 'customers.view',
      }}
    >
      <SMSScreen
        scrollable
        padded={false}
        header={
          <AppHeader
            title={customer?.fullName || 'Customer Profile'}
            subtitle={customer?.customerCode || 'Loading details...'}
            onBackPress={() => router.back()}
            rightAction={
              canEdit && customer ? (
                <SMSButton
                  testID="customer-detail-edit-button"
                  title="Edit"
                  size="sm"
                  variant="secondary"
                  leftIcon={<Edit size={13} color={theme.colors.primary} />}
                  onPress={openEditModal}
                />
              ) : undefined
            }
          />
        }
      >

        <View style={styles.content}>
          {detailQuery.isLoading ? (
            <>
              <SMSSkeletonCard />
              <SMSSkeletonCard />
            </>
          ) : detailQuery.isError ? (
            <SMSErrorState
              title="Unable to load customer profile"
              message={normalizeApiError(detailQuery.error).message}
              retryLabel="Retry"
              onRetry={() => void detailQuery.refetch()}
            />
          ) : customer ? (
            <>
              {allergyText ? (
                <View
                  testID="customer-allergy-banner"
                  style={[
                    styles.allergyBanner,
                    {
                      backgroundColor: theme.colors.dangerSoft,
                      borderColor: theme.colors.danger,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  <AlertTriangle size={18} color={theme.colors.danger} />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: theme.colors.danger,
                        fontWeight: '800',
                        fontSize: 12,
                      }}
                    >
                      Allergy & Safety Alert
                    </Text>
                    <Text style={{ color: theme.colors.textPrimary, fontSize: 12 }}>
                      {allergyText}
                    </Text>
                  </View>
                </View>
              ) : null}

              <SMSCard variant="elevated" style={styles.heroCard}>
                <View style={styles.heroTopRow}>
                  <SMSAvatar
                    name={customer.fullName}
                    uri={customer.profilePhotoUrl}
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
                        {customer.fullName}
                      </Text>
                      <SMSBadge
                        label={statusMeta.label}
                        variant={statusMeta.variant}
                        size="sm"
                      />
                    </View>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                      {customer.customerCode} •{' '}
                      {customer.registeredBranch?.name || 'All Branches'}
                    </Text>
                    <View style={styles.rowWrap}>
                      <SMSBadge
                        label={
                          customer.userId
                            ? `Portal: ${customer.user?.email || 'Linked'}`
                            : 'Walk-In / Staff Profile'
                        }
                        variant={customer.userId ? 'info' : 'neutral'}
                        size="sm"
                      />
                      {customer.customerPreferences?.patchTestOnFile ? (
                        <SMSBadge
                          label="Patch Test on File"
                          variant="success"
                          size="sm"
                        />
                      ) : null}
                    </View>
                  </View>
                </View>

                <View style={styles.rowWrap}>
                  {assignedTags.map((t, idx) => {
                    const chipColor = t.tagColor || theme.colors.primary;
                    return (
                      <View
                        key={t.id || String(idx)}
                        style={[
                          styles.tagPill,
                          {
                            backgroundColor: theme.colors.primarySoft,
                            borderColor: chipColor,
                            borderWidth: 1,
                            borderRadius: theme.radius.pill,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.tagDot,
                            { backgroundColor: chipColor },
                          ]}
                        />
                        <Text
                          style={{
                            color: theme.colors.textPrimary,
                            fontSize: 11,
                            fontWeight: '700',
                          }}
                        >
                          {t.tagName}
                        </Text>
                        {canEdit ? (
                          <Pressable
                            accessibilityLabel={`Remove tag ${t.tagName}`}
                            onPress={() =>
                              void mutations.removeTag.mutateAsync({
                                id: customer.id,
                                tagId: t.id,
                              })
                            }
                          >
                            <X size={12} color={theme.colors.textSecondary} />
                          </Pressable>
                        ) : null}
                      </View>
                    );
                  })}
                  {canEdit ? (
                    <Pressable
                      onPress={() => setTagComposerOpen((p) => !p)}
                      style={[
                        styles.addTagChip,
                        {
                          borderColor: theme.colors.border,
                          borderRadius: theme.radius.pill,
                        },
                      ]}
                    >
                      <Tag size={12} color={theme.colors.primary} />
                      <Text
                        style={{
                          color: theme.colors.primary,
                          fontSize: 11,
                          fontWeight: '600',
                        }}
                      >
                        + Add Tag
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                {tagComposerOpen ? (
                  <View
                    style={[
                      styles.tagComposer,
                      {
                        backgroundColor: theme.colors.background,
                        borderColor: theme.colors.border,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    <SMSInput
                      label="New Tag Name"
                      placeholder="e.g. VIP, Bridal"
                      maxLength={40}
                      value={tagName}
                      onChangeText={setTagName}
                    />
                    <View style={styles.rowWrap}>
                      {TAG_PALETTE.map((hex) => (
                        <Pressable
                          key={hex}
                          onPress={() => setTagColor(hex)}
                          style={[
                            styles.swatch,
                            {
                              backgroundColor: hex,
                              borderWidth: tagColor === hex ? 2 : 0,
                              borderColor: theme.colors.textPrimary,
                            },
                          ]}
                        />
                      ))}
                    </View>
                    {tagSuggestions.length > 0 ? (
                      <View style={styles.rowWrap}>
                        {tagSuggestions.slice(0, 6).map((sg, idx) => {
                          const label = sg.tagName || sg.name || '';
                          if (!label) return null;
                          return (
                            <Pressable
                              key={sg.id || label || String(idx)}
                              onPress={() => setTagName(label)}
                              style={[
                                styles.suggestionPill,
                                {
                                  borderColor: theme.colors.border,
                                  borderRadius: theme.radius.pill,
                                },
                              ]}
                            >
                              <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                                {label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : null}
                    <SMSButton
                      title="Apply Tag"
                      size="sm"
                      loading={mutations.assignTag.isPending}
                      onPress={() => void handleAddTag()}
                    />
                  </View>
                ) : null}

                <View style={styles.heroActions}>
                  {canEdit ? (
                    <SMSButton
                      title="Change Status"
                      size="sm"
                      variant="outline"
                      leftIcon={<ShieldAlert size={13} color={theme.colors.primary} />}
                      onPress={() => {
                        setStatusVal(customer.status || 'active');
                        setStatusReason('');
                        setStatusModalOpen(true);
                      }}
                    />
                  ) : null}
                  {canMerge ? (
                    <SMSButton
                      title="Merge"
                      size="sm"
                      variant="outline"
                      leftIcon={<GitMerge size={13} color={theme.colors.primary} />}
                      onPress={() =>
                        router.push({
                          pathname: '/(staff)/customers/merge' as never,
                          params: { survivingId: customer.id },
                        } as never)
                      }
                    />
                  ) : null}
                  {canDelete ? (
                    <SMSButton
                      testID="customer-archive-button"
                      title="Archive"
                      size="sm"
                      variant="danger"
                      leftIcon={<Trash2 size={13} color="#FFFFFF" />}
                      onPress={() => setArchiveConfirmOpen(true)}
                    />
                  ) : null}
                </View>
              </SMSCard>

              <CustomerLtvStrip
                customerId={customer.id}
                orgId={effectiveOrgId}
                canViewMetrics={canViewMetrics}
                canReconcile={canReconcileMetrics}
              />

              <SMSTabs<DetailTab>
                scrollable
                activeKey={activeTab}
                onChange={setActiveTab}
                items={[
                  { key: 'overview', label: 'Overview & Packages' },
                  { key: 'timeline', label: 'Timeline' },
                  { key: 'favorites', label: 'Favorites' },
                  {
                    key: 'addresses',
                    label: 'Addresses',
                    badgeCount: addresses.length,
                  },
                  { key: 'preferences', label: 'Safety & Consent' },
                  ...(canViewNotes ? [{ key: 'notes' as const, label: 'Notes' }] : []),
                ]}
              />

              {activeTab === 'overview' ? (
                <View style={{ gap: 14 }}>
                  <SMSCard variant="elevated" style={{ gap: 12 }}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontWeight: '700',
                        fontSize: 15,
                      }}
                    >
                      Contact & Verification
                    </Text>

                    <View
                      style={[
                        styles.contactTile,
                        {
                          backgroundColor: theme.colors.background,
                          borderColor: theme.colors.border,
                          borderRadius: theme.radius.md,
                        },
                      ]}
                    >
                      <View style={styles.verifyRow}>
                        <View style={styles.rowGap}>
                          <Mail size={16} color={theme.colors.primary} />
                          <View style={{ flex: 1 }}>
                            <Text
                              style={{
                                color: theme.colors.textPrimary,
                                fontSize: 13,
                                fontWeight: '600',
                              }}
                            >
                              {customer.email || 'No email on file'}
                            </Text>
                            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                              {customer.emailVerifiedAt
                                ? `Verified ${String(customer.emailVerifiedAt).slice(0, 10)}`
                                : 'Email unverified'}
                            </Text>
                          </View>
                        </View>
                        {customer.email && !customer.emailVerifiedAt && canEdit ? (
                          <SMSButton
                            title="Verify"
                            size="sm"
                            variant="outline"
                            onPress={() => {
                              void mutations.sendEmailVerify
                                .mutateAsync(customer.id)
                                .then((res) => {
                                  setDevEmailToken(
                                    res?.token || res?.devToken || '',
                                  );
                                  setEmailToken(res?.token || res?.devToken || '');
                                  setEmailModalOpen(true);
                                });
                            }}
                          />
                        ) : customer.emailVerifiedAt ? (
                          <CheckCircle2 size={16} color={theme.colors.success} />
                        ) : null}
                      </View>
                    </View>

                    <View
                      style={[
                        styles.contactTile,
                        {
                          backgroundColor: theme.colors.background,
                          borderColor: theme.colors.border,
                          borderRadius: theme.radius.md,
                        },
                      ]}
                    >
                      <View style={styles.verifyRow}>
                        <View style={styles.rowGap}>
                          <Phone size={16} color={theme.colors.primary} />
                          <View style={{ flex: 1 }}>
                            <Text
                              style={{
                                color: theme.colors.textPrimary,
                                fontSize: 13,
                                fontWeight: '600',
                              }}
                            >
                              {customer.phoneNormalized ||
                                customer.phoneNumber ||
                                'No phone on file'}
                            </Text>
                            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                              {customer.phoneVerifiedAt
                                ? `Verified ${String(customer.phoneVerifiedAt).slice(0, 10)}`
                                : 'Phone unverified'}
                            </Text>
                          </View>
                        </View>
                        {customer.phoneNumber && !customer.phoneVerifiedAt && canEdit ? (
                          <SMSButton
                            title="Verify OTP"
                            size="sm"
                            variant="outline"
                            onPress={() => {
                              void mutations.sendPhoneVerify
                                .mutateAsync(customer.id)
                                .then((res) => {
                                  setDevPhoneOtp(res?.otp || res?.devOtp || '');
                                  setPhoneOtp(res?.otp || res?.devOtp || '');
                                  setPhoneModalOpen(true);
                                });
                            }}
                          />
                        ) : customer.phoneVerifiedAt ? (
                          <CheckCircle2 size={16} color={theme.colors.success} />
                        ) : null}
                      </View>
                    </View>
                  </SMSCard>

                  <SMSCard variant="elevated" style={{ gap: 6 }}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontWeight: '700',
                        fontSize: 15,
                        marginBottom: 4,
                      }}
                    >
                      Customer Profile Details
                    </Text>

                    <DetailInfoRow
                      label="Customer Code"
                      value={customer.customerCode}
                    />
                    <DetailInfoRow
                      label="Registered Branch"
                      value={customer.registeredBranch?.name || 'All Branches'}
                    />
                    <DetailInfoRow
                      label="Registration Source"
                      value={getSourceLabel(customer.registrationSource)}
                    />
                    <DetailInfoRow
                      label="Gender"
                      value={formatGender(customer.gender)}
                    />
                    <DetailInfoRow
                      label="Date of Birth"
                      value={
                        customer.dateOfBirth
                          ? String(customer.dateOfBirth).slice(0, 10)
                          : '—'
                      }
                    />
                    <DetailInfoRow
                      label="Marketing Consent"
                      value={
                        customer.customerPreferences?.marketingOptInSource
                          ? `Via ${customer.customerPreferences.marketingOptInSource}`
                          : ''
                      }
                      badge={
                        <SMSBadge
                          label={
                            customer.customerPreferences?.marketingOptIn ??
                            customer.marketingOptIn
                              ? 'Opted In'
                              : 'Opted Out'
                          }
                          variant={
                            customer.customerPreferences?.marketingOptIn ??
                            customer.marketingOptIn
                              ? 'success'
                              : 'neutral'
                          }
                          size="sm"
                        />
                      }
                    />
                    <DetailInfoRow
                      label="Preferred Branch"
                      value={
                        customer.customerPreferences?.preferredBranch?.name ||
                        'Any Branch'
                      }
                    />
                    <DetailInfoRow
                      label="Preferred Stylist"
                      value={
                        customer.customerPreferences?.preferredStaff?.fullName ||
                        'No Preference'
                      }
                    />
                    <DetailInfoRow
                      label="Notification Channel"
                      value={String(
                        customer.customerPreferences
                          ?.preferredCommunicationChannel || 'sms',
                      ).toUpperCase()}
                    />
                    <DetailInfoRow
                      label="Language"
                      value={
                        customer.customerPreferences?.languagePreference || 'en'
                      }
                    />
                    {customer.createdAt ? (
                      <DetailInfoRow
                        label="Created"
                        value={String(customer.createdAt).slice(0, 10)}
                      />
                    ) : null}

                    {customer.leadOrigin ? (
                      <View
                        style={[
                          styles.leadBox,
                          {
                            backgroundColor: theme.colors.successSoft,
                            borderColor: theme.colors.success,
                            borderRadius: theme.radius.md,
                            marginTop: 8,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: theme.colors.success,
                            fontWeight: '700',
                            fontSize: 12,
                          }}
                        >
                          Converted from Lead
                          {customer.leadOrigin.leadName
                            ? `: ${customer.leadOrigin.leadName}`
                            : ''}
                        </Text>
                        <Text style={{ color: theme.colors.textPrimary, fontSize: 11 }}>
                          Source:{' '}
                          {getSourceLabel(
                            customer.leadOrigin.leadSource ||
                              customer.leadOrigin.source ||
                              'lead',
                          )}
                          {customer.leadOrigin.sourceDetail
                            ? ` (${customer.leadOrigin.sourceDetail})`
                            : ''}
                        </Text>
                        {customer.leadOrigin.interestedService?.name ? (
                          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                            Initial Interest:{' '}
                            {customer.leadOrigin.interestedService.name}
                          </Text>
                        ) : null}
                        {customer.leadOrigin.convertedAt ? (
                          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                            Converted on{' '}
                            {String(customer.leadOrigin.convertedAt).slice(0, 10)}
                          </Text>
                        ) : null}
                        {can('leads.view') &&
                        (customer.leadOrigin.leadId || customer.leadOrigin.id) ? (
                          <View style={{ marginTop: 6, alignSelf: 'flex-start' }}>
                            <SMSButton
                              title="View Original Lead"
                              size="sm"
                              variant="outline"
                              rightIcon={
                                <ExternalLink size={13} color={theme.colors.primary} />
                              }
                              onPress={() =>
                                router.push({
                                  pathname: '/(staff)/leads/[id]',
                                  params: {
                                    id: (customer.leadOrigin?.leadId ||
                                      customer.leadOrigin?.id) as string,
                                  },
                                })
                              }
                            />
                          </View>
                        ) : null}
                      </View>
                    ) : null}
                  </SMSCard>

                  <CustomerPackagesSection customerId={customer.id} />
                </View>
              ) : null}

              {activeTab === 'timeline' ? (
                <CustomerTimelineTab
                  mode="staff"
                  customerId={customer.id}
                  orgId={effectiveOrgId}
                />
              ) : null}

              {activeTab === 'favorites' ? (
                <CustomerFavoritesTab
                  mode="staff"
                  customerId={customer.id}
                  orgId={effectiveOrgId}
                  canManage={canManageCrm}
                />
              ) : null}

              {activeTab === 'addresses' ? (
                <View style={{ gap: 12 }}>
                  <View style={styles.sectionHeader}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontWeight: '700',
                        fontSize: 15,
                      }}
                    >
                      Saved Addresses ({addresses.length})
                    </Text>
                    {canEdit ? (
                      <SMSButton
                        title="Add Address"
                        size="sm"
                        leftIcon={<Plus size={14} color="#FFFFFF" />}
                        onPress={() => openAddrModal(null)}
                      />
                    ) : null}
                  </View>

                  {addresses.length === 0 ? (
                    <SMSCard variant="outlined">
                      <SMSEmptyState
                        icon={<MapPin size={22} color={theme.colors.textMuted} />}
                        title="No addresses saved"
                        description="Save home, work, or billing addresses for this customer."
                      />
                    </SMSCard>
                  ) : (
                    addresses.map((addr) => (
                      <SMSCard key={addr.id} variant="outlined" style={{ gap: 8 }}>
                        <View style={styles.verifyRow}>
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
                          <SMSBadge
                            label={addr.countryCode}
                            variant="neutral"
                            size="sm"
                          />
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
                          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                            {addr.addressLine2}
                          </Text>
                        ) : null}
                        <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                          {[addr.city, addr.state, addr.postalCode]
                            .filter(Boolean)
                            .join(', ')}
                        </Text>
                        {canEdit ? (
                          <View style={styles.addrActions}>
                            {!addr.isPrimary ? (
                              <SMSButton
                                title="Make Primary"
                                size="sm"
                                variant="ghost"
                                onPress={() =>
                                  void mutations.updateAddress.mutateAsync({
                                    id: customer.id,
                                    addressId: addr.id,
                                    payload: { isPrimary: true },
                                  })
                                }
                              />
                            ) : null}
                            <SMSButton
                              title="Edit"
                              size="sm"
                              variant="outline"
                              leftIcon={<Edit size={12} color={theme.colors.primary} />}
                              onPress={() => openAddrModal(addr)}
                            />
                            <SMSIconButton
                              accessibilityLabel="Delete address"
                              icon={<Trash2 size={16} color={theme.colors.danger} />}
                              onPress={() => setAddrDeleteTarget(addr)}
                            />
                          </View>
                        ) : null}
                      </SMSCard>
                    ))
                  )}
                </View>
              ) : null}

              {activeTab === 'preferences' ? (
                <CustomerPreferencesForm
                  key={`${customer.id}-${customer.customerPreferences?.updatedAt ?? ''}`}
                  customer={customer}
                  branches={branches}
                  staffList={staffList}
                  canEdit={canEdit}
                  updatePreferences={mutations.updatePreferences}
                />
              ) : null}

              {activeTab === 'notes' && canViewNotes ? (
                <View style={{ gap: 12 }}>
                  {canEdit ? (
                    <SMSCard variant="elevated" style={{ gap: 10 }}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontWeight: '700',
                          fontSize: 15,
                        }}
                      >
                        Append-Only Customer Note
                      </Text>
                      <SMSTextarea
                        label="Note"
                        required
                        maxLength={2000}
                        placeholder="Record consultation outcomes, formula ratios, or follow-up details..."
                        value={noteText}
                        error={noteError}
                        onChangeText={(t) => {
                          setNoteText(t);
                          setNoteError('');
                        }}
                      />
                      {canCreateManagerNote ? (
                        <SMSDropdown
                          label="Visibility Tier"
                          value={noteVisibility}
                          onChange={(v) => setNoteVisibility(v as NoteVisibility)}
                          options={[
                            { value: 'all_staff', label: 'All Salon Staff' },
                            {
                              value: 'managers_only',
                              label: 'Managers & Owner Only',
                            },
                          ]}
                        />
                      ) : null}
                      <SMSButton
                        title="Save Note"
                        leftIcon={<MessageSquarePlus size={15} color="#FFFFFF" />}
                        loading={mutations.addNote.isPending}
                        onPress={() => void handleAddNote()}
                        fullWidth
                      />
                    </SMSCard>
                  ) : null}

                  {notesQuery.isLoading ? (
                    <SMSSkeletonCard />
                  ) : notes.length === 0 ? (
                    <SMSCard variant="outlined">
                      <SMSEmptyState
                        title="No notes recorded yet"
                        description="Customer notes are immutable audit records created by salon staff."
                      />
                    </SMSCard>
                  ) : (
                    notes.map((n) => (
                      <SMSCard key={n.id} variant="outlined" style={{ gap: 6 }}>
                        <View style={styles.verifyRow}>
                          <Text
                            style={{
                              color: theme.colors.textPrimary,
                              fontWeight: '700',
                              fontSize: 12,
                            }}
                          >
                            {n.createdBy?.displayName ||
                              n.createdByUser?.displayName ||
                              n.createdByUser?.email ||
                              'Staff Member'}
                          </Text>
                          {n.visibility === 'managers_only' ? (
                            <View style={styles.rowGap}>
                              <Lock size={11} color={theme.colors.danger} />
                              <SMSBadge
                                label="Managers Only"
                                variant="danger"
                                size="sm"
                              />
                            </View>
                          ) : (
                            <SMSBadge label="All Staff" variant="neutral" size="sm" />
                          )}
                        </View>
                        <Text style={{ color: theme.colors.textPrimary, fontSize: 13 }}>
                          {n.noteText}
                        </Text>
                        <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                          {new Date(n.createdAt).toLocaleString()}
                        </Text>
                      </SMSCard>
                    ))
                  )}
                </View>
              ) : null}
            </>
          ) : null}
        </View>

        <SMSModal
          visible={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          title="Edit Customer Profile"
          footer={
            <View style={styles.modalFooter}>
              <SMSButton
                title="Cancel"
                variant="outline"
                onPress={() => setEditModalOpen(false)}
                style={styles.modalBtn}
              />
              <SMSButton
                title="Save Changes"
                loading={mutations.updateCustomer.isPending}
                onPress={() => void handleSaveEdit()}
                style={styles.modalBtn}
              />
            </View>
          }
        >
          <View style={{ gap: 12 }}>
            {editServerErr ? (
              <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
                {editServerErr}
              </Text>
            ) : null}
            <SMSButton
              title={
                uploadingPhoto ? 'Uploading photo...' : 'Change Profile Photo'
              }
              size="sm"
              variant="outline"
              loading={uploadingPhoto}
              leftIcon={<Camera size={14} color={theme.colors.primary} />}
              onPress={() => void handlePickEditPhoto()}
            />
            <SMSInput
              label="Full Name"
              required
              maxLength={150}
              value={editFullName}
              error={editErrors.fullName}
              onChangeText={(t) => {
                setEditFullName(t);
                setEditErrors((p) => ({ ...p, fullName: undefined }));
              }}
            />
            <View style={styles.row}>
              <View style={{ width: 90 }}>
                <SMSInput
                  label="Code"
                  maxLength={8}
                  value={editPhoneCode}
                  onChangeText={setEditPhoneCode}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SMSInput
                  label="Phone Number"
                  maxLength={20}
                  keyboardType="phone-pad"
                  value={editPhone}
                  error={editErrors.phoneNumber}
                  onChangeText={(t) => {
                    setEditPhone(t);
                    setErrorsClean(setEditErrors, 'phoneNumber');
                  }}
                />
              </View>
            </View>
            <SMSInput
              label="Email Address"
              maxLength={150}
              keyboardType="email-address"
              autoCapitalize="none"
              value={editEmail}
              error={editErrors.email}
              onChangeText={(t) => {
                setEditEmail(t);
                setErrorsClean(setEditErrors, 'email');
              }}
            />
            <SMSDatePicker
              label="Date of Birth"
              value={editDob}
              maxDate={new Date()}
              onChange={setEditDob}
            />
            <SMSDropdown
              label="Gender"
              value={editGender}
              onChange={setEditGender}
              options={[
                { value: '', label: 'Unspecified' },
                { value: 'female', label: 'Female' },
                { value: 'male', label: 'Male' },
                { value: 'other', label: 'Other' },
                { value: 'prefer_not_to_say', label: 'Prefer not to say' },
              ]}
            />
            {branches.length > 0 ? (
              <SMSDropdown
                label="Registered Branch"
                value={editBranchId}
                onChange={setEditBranchId}
                options={[
                  { value: '', label: 'All Branches' },
                  ...branches.map((b) => ({ value: b.id, label: b.name })),
                ]}
              />
            ) : null}
          </View>
        </SMSModal>

        <SMSModal
          visible={statusModalOpen}
          onClose={() => setStatusModalOpen(false)}
          title="Change Customer Status"
          footer={
            <View style={styles.modalFooter}>
              <SMSButton
                title="Cancel"
                variant="outline"
                onPress={() => setStatusModalOpen(false)}
                style={styles.modalBtn}
              />
              <SMSButton
                title="Update Status"
                loading={mutations.updateStatus.isPending}
                onPress={() => {
                  if (!customer) return;
                  void mutations.updateStatus
                    .mutateAsync({
                      id: customer.id,
                      payload: {
                        status: statusVal,
                        reason: statusReason.trim() || undefined,
                      },
                    })
                    .then(() => setStatusModalOpen(false));
                }}
                style={styles.modalBtn}
              />
            </View>
          }
        >
          <View style={{ gap: 12 }}>
            <SMSDropdown
              label="Status"
              required
              value={statusVal}
              onChange={setStatusVal}
              options={statusOptions}
            />
            <SMSInput
              label="Reason"
              maxLength={255}
              value={statusReason}
              onChangeText={setStatusReason}
              placeholder="Audit note..."
            />
          </View>
        </SMSModal>

        <SMSModal
          visible={addrModalOpen}
          onClose={() => setAddrModalOpen(false)}
          title={editingAddr ? 'Edit Address' : 'Add Address'}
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
                loading={
                  mutations.addAddress.isPending ||
                  mutations.updateAddress.isPending
                }
                onPress={() => void handleSaveAddress()}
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
                    setErrorsClean(setAddrErrors, 'countryCode');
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
                setErrorsClean(setAddrErrors, 'addressLine1');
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
                    setErrorsClean(setAddrErrors, 'city');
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
              label="Make Primary Address"
              value={addrPrimary}
              onValueChange={setAddrPrimary}
            />
          </View>
        </SMSModal>

        <SMSModal
          visible={emailModalOpen}
          onClose={() => setEmailModalOpen(false)}
          title="Confirm Email Verification"
          footer={
            <SMSButton
              title="Verify Email"
              loading={mutations.confirmEmailVerify.isPending}
              onPress={() => {
                if (!emailToken.trim()) return;
                void mutations.confirmEmailVerify
                  .mutateAsync(emailToken.trim())
                  .then(() => setEmailModalOpen(false));
              }}
              fullWidth
            />
          }
        >
          <View style={{ gap: 10 }}>
            {devEmailToken ? (
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                Dev Token: {devEmailToken}
              </Text>
            ) : null}
            <SMSInput
              label="Verification Token"
              required
              value={emailToken}
              onChangeText={setEmailToken}
              placeholder="Paste email verification token"
            />
          </View>
        </SMSModal>

        <SMSModal
          visible={phoneModalOpen}
          onClose={() => setPhoneModalOpen(false)}
          title="Confirm Phone OTP"
          footer={
            <SMSButton
              title="Confirm OTP"
              loading={mutations.confirmPhoneVerify.isPending}
              onPress={() => {
                if (!customer || !phoneOtp.trim()) return;
                void mutations.confirmPhoneVerify
                  .mutateAsync({ id: customer.id, otp: phoneOtp.trim() })
                  .then(() => setPhoneModalOpen(false));
              }}
              fullWidth
            />
          }
        >
          <View style={{ gap: 10 }}>
            {devPhoneOtp ? (
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                Dev OTP: {devPhoneOtp}
              </Text>
            ) : null}
            <SMSInput
              label="6-Digit OTP"
              required
              keyboardType="number-pad"
              maxLength={8}
              value={phoneOtp}
              onChangeText={setPhoneOtp}
              placeholder="Enter OTP code"
            />
          </View>
        </SMSModal>

        <SMSConfirmationDialog
          visible={Boolean(addrDeleteTarget)}
          onCancel={() => setAddrDeleteTarget(null)}
          onConfirm={() => {
            if (!customer || !addrDeleteTarget) return;
            void mutations.deleteAddress
              .mutateAsync({
                id: customer.id,
                addressId: addrDeleteTarget.id,
              })
              .then(() => setAddrDeleteTarget(null));
          }}
          title="Delete Address?"
          message={`Remove "${addrDeleteTarget?.addressLine1 ?? ''}"?`}
          confirmLabel="Delete Address"
          destructive
          loading={mutations.deleteAddress.isPending}
        />

        <SMSConfirmationDialog
          visible={archiveConfirmOpen}
          onCancel={() => setArchiveConfirmOpen(false)}
          onConfirm={() => {
            if (!customer) return;
            void mutations.archiveCustomer.mutateAsync(customer.id).then(() => {
              setArchiveConfirmOpen(false);
              router.replace('/(staff)/(tabs)/customers');
            });
          }}
          title="Archive Customer Profile?"
          message={`Archive ${customer?.fullName ?? ''} (${customer?.customerCode ?? ''})? Customers with active packages or open bookings cannot be archived.`}
          confirmLabel="Archive Profile"
          destructive
          loading={mutations.archiveCustomer.isPending}
        />
      </SMSScreen>
    </RoutePermissionGate>
  );
}

function setErrorsClean(
  setter: React.Dispatch<React.SetStateAction<Record<string, string | undefined>>>,
  key: string,
) {
  setter((prev) => ({ ...prev, [key]: undefined }));
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  allergyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    padding: 12,
  },
  heroCard: { gap: 12 },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', gap: 10 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagDot: { width: 7, height: 7, borderRadius: 4 },
  addTagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagComposer: { borderWidth: 1, padding: 10, gap: 8 },
  swatch: { width: 20, height: 20, borderRadius: 10 },
  suggestionPill: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  contactTile: { borderWidth: 1, padding: 10 },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  detailRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  verifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  leadBox: { borderWidth: 1, padding: 10, gap: 2 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
