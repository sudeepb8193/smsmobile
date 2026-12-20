import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import {
  AlertCircle,
  Building2,
  Camera,
  Check,
  Phone,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, useBranch, useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { uploadMedia } from '@/lib/media/mediaService';
import { OFFICIAL_ROLE_SLUGS, hasRole } from '@/lib/permissions';
import { queryKeys } from '@/lib/query/queryKeys';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDatePicker, SMSDropdown, SMSSearchInput } from '@/components/forms';
import {
  SMSAvatar,
  SMSButton,
  SMSCard,
  SMSIconButton,
  SMSInput,
  SMSSwitch,
} from '@/components/ui';
import { branchApi } from '@/features/branches';
import { userApi } from '@/features/user';
import { staffApi } from '../api/staff.api';
import type {
  CreateStaffPayload,
  EmploymentStatus,
  EmploymentType,
  MaritalStatus,
  StaffBranchRef,
  StaffGender,
} from '../types';

const GENDER_OPTIONS: { value: StaffGender; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

const INITIAL_STATUS_OPTIONS: { value: EmploymentStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'on_leave', label: 'On Leave' },
  { value: 'suspended', label: 'Suspended' },
];

const EMPLOYMENT_TYPE_OPTIONS: { value: EmploymentType; label: string }[] = [
  { value: 'full_time', label: 'Full-time' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'intern', label: 'Intern' },
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(
  (g) => ({ value: g, label: g }),
);

const MARITAL_OPTIONS: { value: MaritalStatus; label: string }[] = [
  { value: 'single', label: 'Single' },
  { value: 'married', label: 'Married' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function StaffCreateScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { selectedOrganization, selectedBranch } = useBranch();
  const { showToast } = useToast();

  const isSuperAdmin = hasRole(user, [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN]);
  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? null
    : user?.organizationId ?? selectedOrganization?.id ?? null;

  // Identity
  const [fullName, setFullName] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState<Date | null>(null);
  const [gender, setGender] = useState<StaffGender>('prefer_not_to_say');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [employmentStatus, setEmploymentStatus] =
    useState<EmploymentStatus>('active');
  const [suggestingCode, setSuggestingCode] = useState(false);

  // Branch & Position
  const [selectedHomeBranchId, setSelectedHomeBranchId] = useState('');
  const [employmentType, setEmploymentType] =
    useState<EmploymentType>('full_time');
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('');
  const [joiningDate, setJoiningDate] = useState<Date>(() => new Date());
  const [confirmationDate, setConfirmationDate] = useState<Date | null>(null);

  // Personal Contact & National ID
  const [personalPhone, setPersonalPhone] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus>('single');
  const [nationalIdNumber, setNationalIdNumber] = useState('');

  // Lazy User Account Linking
  const [showUserLink, setShowUserLink] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [debouncedUserSearch, setDebouncedUserSearch] = useState('');
  useEffect(() => {
    const trimmed = userSearch.trim();
    if (trimmed === debouncedUserSearch) return;
    const t = setTimeout(() => setDebouncedUserSearch(trimmed), 350);
    return () => clearTimeout(t);
  }, [userSearch, debouncedUserSearch]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedUserLabel, setSelectedUserLabel] = useState('');

  const [bannerError, setBannerError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Fetch active branches
  const branchesQuery = useQuery({
    queryKey: queryKeys.branches.list(effectiveOrgId, {
      status: 'active',
      limit: 50,
    }),
    queryFn: () =>
      branchApi.list({
        organizationId: effectiveOrgId ?? undefined,
        status: 'active',
        limit: 50,
        sortBy: 'name',
        sortOrder: 'asc',
      }),
    enabled: Boolean(effectiveOrgId),
    staleTime: 5 * 60_000,
  });

  const eligibleBranches = useMemo<StaffBranchRef[]>(() => {
    const raw = branchesQuery.data as
      | { data?: StaffBranchRef[]; items?: StaffBranchRef[] }
      | StaffBranchRef[]
      | undefined;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.data)) return raw.data;
    if (Array.isArray(raw?.items)) return raw.items;
    return [];
  }, [branchesQuery.data]);

  const effectiveHomeBranchId = useMemo(() => {
    if (
      selectedHomeBranchId &&
      eligibleBranches.some((b) => b.id === selectedHomeBranchId)
    ) {
      return selectedHomeBranchId;
    }
    if (
      selectedBranch?.id &&
      eligibleBranches.some((b) => b.id === selectedBranch.id)
    ) {
      return selectedBranch.id;
    }
    return eligibleBranches[0]?.id ?? '';
  }, [eligibleBranches, selectedBranch, selectedHomeBranchId]);

  // Lazy User Fetch (only when Account Linking enabled)
  const usersQuery = useQuery({
    queryKey: queryKeys.users.list(effectiveOrgId, {
      limit: 15,
      search: debouncedUserSearch || undefined,
      status: 'active',
      context: 'staff-create',
    }),
    queryFn: () =>
      userApi.getUsers({
        organizationId: effectiveOrgId ?? undefined,
        limit: 15,
        search: debouncedUserSearch || undefined,
        status: 'active',
      }),
    enabled: Boolean(showUserLink && effectiveOrgId),
    staleTime: 60_000,
  });

  const usersList = usersQuery.data?.items ?? [];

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
      setUploadingPhoto(true);
      const uploaded = await uploadMedia(
        {
          uri: asset.uri,
          name: asset.fileName ?? `staff-${Date.now()}.jpg`,
          type: asset.mimeType ?? 'image/jpeg',
        },
        'staff',
      );
      setProfilePhotoUrl(uploaded.url || uploaded.fileUrl);
      showToast({ variant: 'success', message: 'Profile photo uploaded.' });
    } catch {
      showToast({ variant: 'error', message: 'Failed to upload profile photo.' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSuggestCode = async () => {
    if (suggestingCode || !effectiveOrgId) return;
    setSuggestingCode(true);
    try {
      const res = await staffApi.suggestEmployeeCode('EMP', effectiveOrgId);
      if (res?.employeeCode) {
        setEmployeeCode(res.employeeCode);
        setErrors((p) => ({ ...p, employeeCode: '' }));
        showToast({
          variant: 'info',
          message: `Suggested employee code: ${res.employeeCode}`,
        });
      }
    } catch (err) {
      showToast({
        variant: 'error',
        message: isSmsApiError(err)
          ? err.message
          : 'Failed to suggest employee code',
      });
    } finally {
      setSuggestingCode(false);
    }
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateStaffPayload) =>
      staffApi.createStaff(payload, effectiveOrgId),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.staff.all });
      showToast({
        variant: 'success',
        message: `Employee "${created?.fullName || fullName.trim()}" created successfully.`,
      });
      if (created?.id) {
        router.replace(`/(staff)/employees/${created.id}` as never);
      } else {
        router.replace('/(staff)/employees' as never);
      }
    },
    onError: (err) => {
      const msg = isSmsApiError(err)
        ? err.message
        : 'Failed to create employee profile';
      const code = isSmsApiError(err) ? err.code : '';
      const nextErrs: Record<string, string> = {};
      if (code === 'DUPLICATE_EMPLOYEE_CODE') nextErrs.employeeCode = msg;
      else if (code === 'USER_ALREADY_LINKED' || code === 'USER_NOT_ACTIVE')
        nextErrs.userId = msg;
      else if (code === 'BRANCH_NOT_ACTIVE' || code === 'BRANCH_CLOSED')
        nextErrs.homeBranchId = msg;
      else setBannerError(msg);
      if (Object.keys(nextErrs).length > 0) setErrors(nextErrs);
      showToast({ variant: 'error', message: msg });
    },
  });

  const validate = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = 'Full name is required';
    if (!effectiveHomeBranchId)
      errs.homeBranchId = 'Home Branch assignment is required';

    const joinStr = toYmd(joiningDate);
    const todayStr = toYmd(new Date());
    if (dateOfBirth && toYmd(dateOfBirth) > todayStr) {
      errs.dateOfBirth = 'Date of birth cannot be in the future';
    }
    if (confirmationDate && toYmd(confirmationDate) < joinStr) {
      errs.confirmationDate = 'Confirmation date cannot be before joining date';
    }
    if (
      personalEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalEmail.trim())
    ) {
      errs.personalEmail = 'Please enter a valid email address';
    }
    if (
      personalPhone.trim() &&
      !/^\+?[0-9\s-]{7,20}$/.test(personalPhone.trim())
    ) {
      errs.personalPhone =
        'Please enter a valid phone number (7-20 digits)';
    }
    return errs;
  };

  const handleSubmit = () => {
    setBannerError(null);
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      showToast({
        variant: 'error',
        message: 'Please fix the highlighted validation errors.',
      });
      return;
    }
    setErrors({});

    createMutation.mutate({
      fullName: fullName.trim(),
      employeeCode: employeeCode.trim() || undefined,
      homeBranchId: effectiveHomeBranchId,
      dateOfBirth: dateOfBirth ? toYmd(dateOfBirth) : undefined,
      gender,
      profilePhotoUrl: profilePhotoUrl || undefined,
      employmentStatus,
      userId: showUserLink && selectedUserId ? selectedUserId : undefined,
      designation: designation.trim() || undefined,
      department: department.trim() || undefined,
      employmentType,
      joiningDate: toYmd(joiningDate),
      confirmationDate: confirmationDate ? toYmd(confirmationDate) : undefined,
      personalPhone: personalPhone.trim() || undefined,
      personalEmail: personalEmail.trim() || undefined,
      addressLine1: addressLine1.trim() || undefined,
      addressLine2: addressLine2.trim() || undefined,
      city: city.trim() || undefined,
      state: stateName.trim() || undefined,
      postalCode: postalCode.trim() || undefined,
      countryCode: 'IN',
      bloodGroup: bloodGroup || undefined,
      maritalStatus,
      nationalIdNumber: nationalIdNumber.trim() || undefined,
    });
  };

  return (
    <SMSScreen
      scrollable
      keyboardAware
      header={
        <AppHeader
          testID="staff-create-header"
          title="Onboard New Employee"
          subtitle="Create HR employee profile & Home Branch assignment"
          onBackPress={() => router.back()}
        />
      }
    >
      <View style={styles.container}>
        {bannerError ? (
          <View
            style={[
              styles.errorBanner,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <AlertCircle size={16} color={theme.colors.danger} />
            <Text
              style={{
                color: theme.colors.danger,
                fontSize: theme.typography.fontSizes.xs,
                flex: 1,
              }}
            >
              {bannerError}
            </Text>
          </View>
        ) : null}

        {/* Section 1: Profile & Identity */}
        <SMSCard style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <User size={16} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Profile & Identity
            </Text>
          </View>

          <View style={styles.photoRow}>
            <SMSAvatar
              name={fullName || 'New Employee'}
              uri={profilePhotoUrl}
              size="lg"
              goldRing={Boolean(profilePhotoUrl)}
            />
            <View style={styles.photoActions}>
              <SMSButton
                testID="staff-photo-pick-btn"
                title={profilePhotoUrl ? 'Change Photo' : 'Upload Photo (Optional)'}
                variant="outline"
                size="sm"
                leftIcon={<Camera size={14} color={theme.colors.primary} />}
                loading={uploadingPhoto}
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
            testID="staff-create-fullname-input"
            label="Full Name"
            required
            placeholder="e.g. Sarah Jenkins"
            value={fullName}
            maxLength={150}
            error={errors.fullName}
            helperText={`${fullName.length}/150 characters`}
            onChangeText={(t) => {
              setFullName(t.slice(0, 150));
              if (errors.fullName) setErrors((p) => ({ ...p, fullName: '' }));
            }}
          />

          <View style={styles.codeWrap}>
            <View style={styles.codeHeaderRow}>
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.semibold,
                }}
              >
                Employee Code ({employeeCode.length}/30)
              </Text>
              <SMSButton
                testID="staff-suggest-code-btn"
                title="Auto-generate"
                variant="ghost"
                size="sm"
                leftIcon={<Sparkles size={12} color={theme.colors.primary} />}
                loading={suggestingCode}
                onPress={() => void handleSuggestCode()}
              />
            </View>
            <SMSInput
              testID="staff-create-code-input"
              placeholder="e.g. EMP-0042 (Auto if blank)"
              value={employeeCode}
              maxLength={30}
              error={errors.employeeCode}
              onChangeText={(t) => {
                setEmployeeCode(t.slice(0, 30));
                if (errors.employeeCode)
                  setErrors((p) => ({ ...p, employeeCode: '' }));
              }}
            />
          </View>

          <SMSDatePicker
            testID="staff-create-dob-picker"
            label="Date of Birth"
            placeholder="Select date of birth"
            value={dateOfBirth}
            error={errors.dateOfBirth}
            onChange={(d) => {
              setDateOfBirth(d);
              if (errors.dateOfBirth)
                setErrors((p) => ({ ...p, dateOfBirth: '' }));
            }}
          />

          <SMSDropdown
            label="Gender"
            options={GENDER_OPTIONS}
            value={gender}
            onChange={setGender}
          />

          <SMSDropdown
            label="Initial Status"
            options={INITIAL_STATUS_OPTIONS}
            value={employmentStatus}
            onChange={setEmploymentStatus}
          />
        </SMSCard>

        {/* Section 2: Home Branch & Position */}
        <SMSCard style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Building2 size={16} color={theme.colors.success} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Home Branch & Initial Position
            </Text>
          </View>

          <SMSDropdown
            testID="staff-create-branch-select"
            label="Designated Home Branch"
            required
            searchable
            placeholder={
              branchesQuery.isLoading
                ? 'Loading active branches...'
                : 'Select Home Branch...'
            }
            options={eligibleBranches.map((b) => ({
              value: b.id,
              label: `${b.name}${b.code ? ` (${b.code})` : ''}`,
            }))}
            value={effectiveHomeBranchId}
            error={errors.homeBranchId}
            helperText="Every employee belongs to one Home Branch for base scheduling."
            onChange={(val) => {
              setSelectedHomeBranchId(val);
              if (errors.homeBranchId)
                setErrors((p) => ({ ...p, homeBranchId: '' }));
            }}
          />

          <SMSDropdown
            label="Employment Type"
            required
            options={EMPLOYMENT_TYPE_OPTIONS}
            value={employmentType}
            onChange={setEmploymentType}
          />

          <SMSInput
            testID="staff-create-designation-input"
            label="Designation / Title"
            placeholder="e.g. Master Stylist"
            value={designation}
            maxLength={100}
            onChangeText={(t) => setDesignation(t.slice(0, 100))}
          />

          <SMSInput
            testID="staff-create-department-input"
            label="Department"
            placeholder="e.g. Hair Care, Spa"
            value={department}
            maxLength={100}
            onChangeText={(t) => setDepartment(t.slice(0, 100))}
          />

          <SMSDatePicker
            testID="staff-create-joining-picker"
            label="Joining Date"
            required
            value={joiningDate}
            onChange={setJoiningDate}
          />

          <SMSDatePicker
            testID="staff-create-confirmation-picker"
            label="Confirmation Date (Optional)"
            value={confirmationDate}
            error={errors.confirmationDate}
            onChange={(d) => {
              setConfirmationDate(d);
              if (errors.confirmationDate)
                setErrors((p) => ({ ...p, confirmationDate: '' }));
            }}
          />
        </SMSCard>

        {/* Section 3: Personal Contact & National ID */}
        <SMSCard style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Phone size={16} color={theme.colors.info} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Personal Contact & National ID (Optional)
            </Text>
          </View>

          <SMSInput
            testID="staff-create-phone-input"
            label="Personal Phone"
            keyboardType="phone-pad"
            placeholder="+91 9876543210"
            value={personalPhone}
            maxLength={20}
            error={errors.personalPhone}
            onChangeText={(t) => {
              setPersonalPhone(t.slice(0, 20));
              if (errors.personalPhone)
                setErrors((p) => ({ ...p, personalPhone: '' }));
            }}
          />

          <SMSInput
            testID="staff-create-email-input"
            label="Personal Email"
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="employee@personal.com"
            value={personalEmail}
            maxLength={150}
            error={errors.personalEmail}
            onChangeText={(t) => {
              setPersonalEmail(t.slice(0, 150));
              if (errors.personalEmail)
                setErrors((p) => ({ ...p, personalEmail: '' }));
            }}
          />

          <SMSInput
            label="Address Line 1"
            placeholder="Street address, flat / unit number"
            value={addressLine1}
            maxLength={200}
            onChangeText={(t) => setAddressLine1(t.slice(0, 200))}
          />

          <SMSInput
            label="Address Line 2 (Optional)"
            placeholder="Apartment, suite, landmark"
            value={addressLine2}
            maxLength={200}
            onChangeText={(t) => setAddressLine2(t.slice(0, 200))}
          />

          <SMSInput
            label="City"
            value={city}
            maxLength={80}
            onChangeText={(t) => setCity(t.slice(0, 80))}
          />

          <SMSInput
            label="State / Province"
            value={stateName}
            maxLength={80}
            onChangeText={(t) => setStateName(t.slice(0, 80))}
          />

          <SMSInput
            label="Postal Code"
            value={postalCode}
            maxLength={20}
            onChangeText={(t) => setPostalCode(t.slice(0, 20))}
          />

          <SMSDropdown
            label="Blood Group"
            placeholder="Select blood group..."
            options={BLOOD_GROUPS}
            value={bloodGroup}
            onChange={setBloodGroup}
          />

          <SMSDropdown
            label="Marital Status"
            options={MARITAL_OPTIONS}
            value={maritalStatus}
            onChange={setMaritalStatus}
          />

          <SMSInput
            label="National ID (Encrypted at rest)"
            placeholder="e.g. Aadhaar / SSN"
            value={nationalIdNumber}
            maxLength={100}
            helperText="Encrypted with AES-256 in backend database before storage."
            onChangeText={(t) => setNationalIdNumber(t.slice(0, 100))}
          />
        </SMSCard>

        {/* Section 4: Link System Login Account */}
        <SMSCard style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Shield size={16} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Link System Login Account (Optional)
            </Text>
          </View>

          <SMSSwitch
            testID="staff-create-enable-link-switch"
            value={showUserLink}
            onValueChange={(next) => {
              setShowUserLink(next);
              if (!next) {
                setSelectedUserId('');
                setSelectedUserLabel('');
              }
            }}
            label="Enable Account Linking"
            description="Attach an existing active login user account to this employee."
          />

          {showUserLink ? (
            <View style={styles.linkBody}>
              {selectedUserId ? (
                <View
                  style={[
                    styles.selectedUserBox,
                    {
                      backgroundColor: theme.colors.primarySoft,
                      borderColor: theme.colors.primary,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 12,
                      fontWeight: theme.typography.fontWeights.bold,
                      flex: 1,
                    }}
                  >
                    {selectedUserLabel}
                  </Text>
                  <SMSIconButton
                    accessibilityLabel="Clear selected user"
                    icon={<X size={14} color={theme.colors.danger} />}
                    onPress={() => {
                      setSelectedUserId('');
                      setSelectedUserLabel('');
                    }}
                  />
                </View>
              ) : null}

              <SMSSearchInput
                testID="staff-create-user-search-input"
                placeholder="Search active users by name or email..."
                value={userSearch}
                onChangeText={setUserSearch}
              />

              {errors.userId ? (
                <Text style={{ color: theme.colors.danger, fontSize: 11 }}>
                  {errors.userId}
                </Text>
              ) : null}

              <View style={styles.userList}>
                {usersList.map((u) => {
                  const selected = selectedUserId === u.id;
                  return (
                    <SMSButton
                      key={u.id}
                      testID={`staff-create-pick-user-${u.id}`}
                      title={`${u.displayName || u.email} (${u.email ?? ''})`}
                      variant={selected ? 'primary' : 'outline'}
                      size="sm"
                      leftIcon={
                        selected ? (
                          <Check size={14} color={theme.colors.onPrimary} />
                        ) : undefined
                      }
                      onPress={() => {
                        if (selected) {
                          setSelectedUserId('');
                          setSelectedUserLabel('');
                        } else {
                          setSelectedUserId(u.id);
                          setSelectedUserLabel(
                            `${u.displayName || u.email} (${u.email ?? ''})`,
                          );
                        }
                      }}
                    />
                  );
                })}
                {usersList.length === 0 && !usersQuery.isLoading ? (
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: 12,
                      textAlign: 'center',
                      paddingVertical: 8,
                    }}
                  >
                    No active eligible users found.
                  </Text>
                ) : null}
              </View>
            </View>
          ) : null}
        </SMSCard>

        {/* Actions */}
        <View style={styles.footerActions}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={createMutation.isPending}
            onPress={() => router.back()}
            style={styles.footerBtn}
          />
          <SMSButton
            testID="staff-create-submit-btn"
            title={
              createMutation.isPending
                ? 'Onboarding...'
                : 'Complete Onboarding'
            }
            variant="primary"
            loading={createMutation.isPending}
            onPress={handleSubmit}
            style={styles.footerBtn}
          />
        </View>
      </View>
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, paddingBottom: 24 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  card: { gap: 12 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  photoActions: { flex: 1, gap: 6 },
  codeWrap: { gap: 4 },
  codeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  linkBody: { gap: 10 },
  selectedUserBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  userList: { gap: 6 },
  footerActions: { flexDirection: 'row', gap: 10 },
  footerBtn: { flex: 1 },
});
