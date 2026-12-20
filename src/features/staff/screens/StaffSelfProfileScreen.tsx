import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import {
  Award,
  Briefcase,
  Building2,
  Camera,
  Edit2,
  FileText,
  Phone,
  Scissors,
  User,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, useBranch, useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { uploadMedia } from '@/lib/media/mediaService';
import { queryKeys } from '@/lib/query/queryKeys';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import { SMSDropdown } from '@/components/forms';
import {
  SMSAvatar,
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSInput,
  SMSModal,
  SMSTabs,
} from '@/components/ui';
import { staffApi } from '../api/staff.api';
import { useMyStaffSelfProfileQuery } from '../api/staff.queries';
import { StaffStatusBadge } from '../components/StaffStatusBadge';
import type {
  StaffGender,
  StaffRecord,
  UpdateMyProfilePayload,
} from '../types';

type SelfTabKey =
  | 'personal'
  | 'contacts'
  | 'emergency'
  | 'employment'
  | 'skills'
  | 'documents'
  | 'branches';

const SELF_TABS: { key: SelfTabKey; label: string }[] = [
  { key: 'personal', label: 'Personal Info' },
  { key: 'contacts', label: 'Contact Details' },
  { key: 'emergency', label: 'Emergency Contacts' },
  { key: 'employment', label: 'Employment History' },
  { key: 'skills', label: 'Skills & Qualifications' },
  { key: 'documents', label: 'Documents' },
  { key: 'branches', label: 'My Branches' },
];

const GENDER_OPTIONS: { value: StaffGender; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

function EditMyProfileModal({
  visible,
  onClose,
  staff,
  userEmail,
  userPhone,
  onSave,
  loading,
}: {
  visible: boolean;
  onClose: () => void;
  staff: StaffRecord | null;
  userEmail?: string | null;
  userPhone?: string | null;
  onSave: (payload: UpdateMyProfilePayload) => Promise<void>;
  loading: boolean;
}) {
  if (!visible || !staff) return null;
  return (
    <EditMyProfileModalBody
      key={staff.id}
      visible={visible}
      onClose={onClose}
      staff={staff}
      userEmail={userEmail}
      userPhone={userPhone}
      onSave={onSave}
      loading={loading}
    />
  );
}

function EditMyProfileModalBody({
  visible,
  onClose,
  staff,
  userEmail,
  userPhone,
  onSave,
  loading,
}: {
  visible: boolean;
  onClose: () => void;
  staff: StaffRecord;
  userEmail?: string | null;
  userPhone?: string | null;
  onSave: (payload: UpdateMyProfilePayload) => Promise<void>;
  loading: boolean;
}) {
  const { showToast } = useToast();
  const theme = useSmsTheme();
  const [fullName, setFullName] = useState(staff.fullName);
  const [gender, setGender] = useState<StaffGender>(
    staff.gender ?? 'prefer_not_to_say',
  );
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(
    staff.profilePhotoUrl ?? '',
  );
  const [personalPhone, setPersonalPhone] = useState(
    staff.contacts?.personalPhone ?? userPhone ?? '',
  );
  const [personalEmail, setPersonalEmail] = useState(
    staff.contacts?.personalEmail ?? userEmail ?? '',
  );
  const [addressLine1, setAddressLine1] = useState(
    staff.contacts?.addressLine1 ?? '',
  );
  const [city, setCity] = useState(staff.contacts?.city ?? '');
  const [postalCode, setPostalCode] = useState(staff.contacts?.postalCode ?? '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handlePickPhoto = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (res.canceled || !res.assets[0]) return;
      const asset = res.assets[0];
      setUploading(true);
      const uploaded = await uploadMedia(
        {
          uri: asset.uri,
          name: asset.fileName ?? `self-photo-${Date.now()}.jpg`,
          type: asset.mimeType ?? 'image/jpeg',
        },
        'staff',
      );
      setProfilePhotoUrl(uploaded.url || uploaded.fileUrl);
    } catch {
      showToast({ variant: 'error', message: 'Failed to upload profile photo.' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!fullName.trim()) {
      setError('Full Name is required');
      return;
    }
    setError('');
    await onSave({
      fullName: fullName.trim(),
      gender,
      profilePhotoUrl: profilePhotoUrl || undefined,
      personalPhone: personalPhone.trim() || undefined,
      personalEmail: personalEmail.trim() || undefined,
      addressLine1: addressLine1.trim() || undefined,
      city: city.trim() || undefined,
      postalCode: postalCode.trim() || undefined,
    });
    onClose();
  };

  return (
    <SMSModal
      testID="edit-self-profile-modal"
      visible={visible}
      onClose={loading || uploading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading && !uploading}
      title="Edit My Profile"
      footer={
        <View style={styles.modalFooter}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={onClose}
            disabled={loading || uploading}
            style={styles.modalBtn}
          />
          <SMSButton
            testID="save-self-profile-btn"
            title="Save Changes"
            variant="primary"
            loading={loading}
            disabled={uploading}
            onPress={() => void handleSubmit()}
            style={styles.modalBtn}
          />
        </View>
      }
    >
      <View style={styles.modalBody}>
        <SMSButton
          title="Update Profile Photo"
          variant="outline"
          size="sm"
          leftIcon={<Camera size={14} color={theme.colors.primary} />}
          loading={uploading}
          onPress={() => void handlePickPhoto()}
        />
        <SMSInput
          testID="self-profile-fullname-input"
          label="Full Name"
          required
          value={fullName}
          maxLength={150}
          error={error}
          onChangeText={(t) => {
            setFullName(t.slice(0, 150));
            if (error) setError('');
          }}
        />
        <SMSDropdown
          label="Gender"
          options={GENDER_OPTIONS}
          value={gender}
          onChange={setGender}
        />
        <SMSInput
          label="Personal Phone"
          keyboardType="phone-pad"
          value={personalPhone}
          maxLength={20}
          onChangeText={(t) => setPersonalPhone(t.slice(0, 20))}
        />
        <SMSInput
          label="Personal Email"
          keyboardType="email-address"
          autoCapitalize="none"
          value={personalEmail}
          maxLength={150}
          onChangeText={(t) => setPersonalEmail(t.slice(0, 150))}
        />
        <SMSInput
          label="Address Line 1"
          value={addressLine1}
          maxLength={200}
          onChangeText={(t) => setAddressLine1(t.slice(0, 200))}
        />
        <SMSInput
          label="City"
          value={city}
          maxLength={80}
          onChangeText={(t) => setCity(t.slice(0, 80))}
        />
        <SMSInput
          label="Postal Code"
          value={postalCode}
          maxLength={20}
          onChangeText={(t) => setPostalCode(t.slice(0, 20))}
        />
      </View>
    </SMSModal>
  );
}

export function StaffSelfProfileScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { selectedOrganization } = useBranch();
  const { showToast } = useToast();

  const orgId = user?.organizationId ?? selectedOrganization?.id ?? null;
  const profileQuery = useMyStaffSelfProfileQuery(orgId, true);
  const staff = profileQuery.data ?? null;

  const [activeTab, setActiveTab] = useState<SelfTabKey>('personal');
  const [editOpen, setEditOpen] = useState(false);

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateMyProfilePayload) =>
      staffApi.updateMyProfile(payload, orgId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.staff.all });
      showToast({ variant: 'success', message: 'Profile updated successfully.' });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: isSmsApiError(err) ? err.message : 'Failed to update profile.',
      });
    },
  });

  const emergencyContacts =
    staff?.emergencyContacts ?? staff?.staffEmergencyContacts ?? [];
  const employmentHistory =
    staff?.employmentHistory ?? staff?.staffEmploymentHistory ?? [];
  const qualifications =
    staff?.qualifications ?? staff?.staffQualifications ?? [];
  const documents = staff?.documents ?? staff?.staffDocuments ?? [];
  const branchAssignments =
    staff?.branchAssignments ?? staff?.staffBranchAssignments ?? [];

  const addressDisplay =
    [
      staff?.contacts?.addressLine1,
      staff?.contacts?.addressLine2,
      staff?.contacts?.city,
      staff?.contacts?.state,
      staff?.contacts?.postalCode,
      staff?.contacts?.countryCode,
    ]
      .filter(Boolean)
      .join(', ') || '—';

  return (
    <SMSScreen
      scrollable
      header={
        <AppHeader
          testID="staff-self-profile-header"
          title="My Staff Profile"
          subtitle="Employee dossier, credentials & services"
          onBackPress={() => router.back()}
        />
      }
    >
      {profileQuery.isLoading ? (
        <SMSLoading label="Loading your employee profile..." />
      ) : profileQuery.isError || !staff ? (
        <SMSErrorState
          title="Profile Not Found"
          message="Your user account is not yet connected to an active employee record. Contact your Salon Manager."
          onRetry={() => void profileQuery.refetch()}
        />
      ) : (
        <View style={styles.container}>
          <SMSCard testID="staff-self-hero" style={styles.heroCard}>
            <View style={styles.heroRow}>
              <SMSAvatar
                name={staff.fullName}
                uri={staff.profilePhotoUrl}
                size="lg"
                goldRing
              />
              <View style={styles.heroMeta}>
                <View style={styles.nameRow}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.md,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {staff.fullName}
                  </Text>
                  <StaffStatusBadge status={staff.employmentStatus} />
                </View>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                  {staff.employeeCode} •{' '}
                  {staff.currentEmployment?.designation || 'Staff Member'}
                </Text>
                {staff.homeBranch?.name ? (
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Home: {staff.homeBranch.name}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={styles.heroActions}>
              <SMSButton
                testID="edit-self-profile-btn"
                title="Edit Profile"
                variant="outline"
                size="sm"
                leftIcon={<Edit2 size={13} color={theme.colors.primary} />}
                onPress={() => setEditOpen(true)}
              />
              <SMSButton
                testID="self-profile-my-services-btn"
                title="My Services & Specialties"
                variant="primary"
                size="sm"
                leftIcon={<Scissors size={13} color={theme.colors.onPrimary} />}
                onPress={() =>
                  router.push('/(staff)/designations/my-services' as never)
                }
              />
              <SMSButton
                testID="self-profile-designations-btn"
                title="Designations & Skills"
                variant="secondary"
                size="sm"
                leftIcon={<Briefcase size={13} color={theme.colors.primary} />}
                onPress={() =>
                  router.push(`/(staff)/designations/${staff.id}` as never)
                }
              />
            </View>
          </SMSCard>

          <SMSTabs
            testID="staff-self-profile-tabs"
            scrollable
            items={SELF_TABS}
            activeKey={activeTab}
            onChange={setActiveTab}
          />

          {activeTab === 'personal' ? (
            <SMSCard style={styles.sectionCard}>
              <View style={styles.secHead}>
                <User size={15} color={theme.colors.primary} />
                <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
                  Personal Information
                </Text>
              </View>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                Employee Code: {staff.employeeCode}
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                Gender: {(staff.gender ?? 'prefer_not_to_say').replace(/_/g, ' ')}
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                Date of Birth:{' '}
                {staff.dateOfBirth
                  ? new Date(staff.dateOfBirth).toLocaleDateString()
                  : '—'}
              </Text>
            </SMSCard>
          ) : null}

          {activeTab === 'contacts' ? (
            <SMSCard style={styles.sectionCard}>
              <View style={styles.secHead}>
                <Phone size={15} color={theme.colors.primary} />
                <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
                  Contact Details
                </Text>
              </View>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                Phone: {staff.contacts?.personalPhone || '—'}
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                Email: {staff.contacts?.personalEmail || user?.email || '—'}
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                Address: {addressDisplay}
              </Text>
            </SMSCard>
          ) : null}

          {activeTab === 'emergency' ? (
            <SMSCard style={styles.sectionCard}>
              <View style={styles.secHead}>
                <Users size={15} color={theme.colors.warning} />
                <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
                  Emergency Contacts ({emergencyContacts.length})
                </Text>
              </View>
              {emergencyContacts.length === 0 ? (
                <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                  No emergency contacts recorded yet.
                </Text>
              ) : (
                emergencyContacts.map((ec) => (
                  <View key={ec.id} style={styles.itemLine}>
                    <Text style={{ color: theme.colors.textPrimary, fontSize: 13 }}>
                      {ec.contactName} ({ec.relationship || 'Contact'})
                    </Text>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                      {ec.phoneNumber} • {ec.priority}
                    </Text>
                  </View>
                ))
              )}
            </SMSCard>
          ) : null}

          {activeTab === 'employment' ? (
            <SMSCard style={styles.sectionCard}>
              <View style={styles.secHead}>
                <Briefcase size={15} color={theme.colors.primary} />
                <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
                  Employment History ({employmentHistory.length})
                </Text>
              </View>
              {employmentHistory.map((h) => (
                <View key={h.id} style={styles.itemLine}>
                  <Text style={{ color: theme.colors.textPrimary, fontSize: 13 }}>
                    {h.designation} • {h.department}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Effective {new Date(h.effectiveFrom).toLocaleDateString()}
                  </Text>
                </View>
              ))}
            </SMSCard>
          ) : null}

          {activeTab === 'skills' ? (
            <SMSCard style={styles.sectionCard}>
              <View style={styles.secHead}>
                <Award size={15} color={theme.colors.info} />
                <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
                  Skills & Qualifications ({qualifications.length})
                </Text>
              </View>
              {qualifications.length === 0 ? (
                <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                  No qualifications recorded yet.
                </Text>
              ) : (
                qualifications.map((q) => (
                  <View key={q.id} style={styles.itemLine}>
                    <Text style={{ color: theme.colors.textPrimary, fontSize: 13 }}>
                      {q.title}
                    </Text>
                    <SMSBadge
                      label={q.recordType === 'skill_tag' ? 'Skill Tag' : 'Certificate'}
                      variant="primary"
                      size="sm"
                    />
                  </View>
                ))
              )}
            </SMSCard>
          ) : null}

          {activeTab === 'documents' ? (
            <SMSCard style={styles.sectionCard}>
              <View style={styles.secHead}>
                <FileText size={15} color={theme.colors.primary} />
                <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
                  HR Documents ({documents.length})
                </Text>
              </View>
              {documents.length === 0 ? (
                <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                  No HR documents uploaded.
                </Text>
              ) : (
                documents.map((d) => (
                  <View key={d.id} style={styles.itemLine}>
                    <Text style={{ color: theme.colors.textPrimary, fontSize: 13 }}>
                      {d.fileName}
                    </Text>
                    <SMSBadge label={d.status} variant="neutral" size="sm" />
                  </View>
                ))
              )}
            </SMSCard>
          ) : null}

          {activeTab === 'branches' ? (
            <SMSCard style={styles.sectionCard}>
              <View style={styles.secHead}>
                <Building2 size={15} color={theme.colors.success} />
                <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
                  Assigned Branches ({branchAssignments.length || 1})
                </Text>
              </View>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 13 }}>
                Home: {staff.homeBranch?.name ?? 'Primary Branch'}
              </Text>
              {branchAssignments.map((b) => (
                <Text
                  key={b.id}
                  style={{ color: theme.colors.textSecondary, fontSize: 12 }}
                >
                  • {b.branch?.name ?? 'Branch'} ({b.assignmentType})
                </Text>
              ))}
            </SMSCard>
          ) : null}

          <EditMyProfileModal
            visible={editOpen}
            onClose={() => setEditOpen(false)}
            staff={staff}
            userEmail={user?.email}
            userPhone={staff.contacts?.personalPhone}
            loading={updateMutation.isPending}
            onSave={async (payload) => {
              await updateMutation.mutateAsync(payload);
            }}
          />
        </View>
      )}
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, paddingBottom: 24 },
  heroCard: { gap: 12 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroMeta: { flex: 1, gap: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sectionCard: { gap: 10 },
  secHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemLine: { gap: 4, paddingVertical: 4 },
  modalBody: { gap: 10 },
  modalFooter: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1 },
});
