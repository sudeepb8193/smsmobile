import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import {
  AlertCircle,
  Building2,
  Check,
  Clock,
  Copy,
  ImagePlus,
  MapPin,
  Phone,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { runtimeConfig } from '@/config';
import { useSmsTheme } from '@/theme';
import { useBranch, useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import {
  getRandomPicsumUrl,
  useResolvedImageSource,
} from '@/lib/media/mediaService';
import {
  DatePickerField,
  SelectField,
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSInput,
  SMSSwitch,
  TimeField,
  type SMSTimeValue,
} from '@/components';
import { branchApi } from '../api/branch.api';
import {
  buildBranchFormDefaults,
  createBranchFormSchema,
  mapBranchFormToPayload,
  type BranchFormValues,
} from '../schemas/branchForm.schema';
import type {
  BranchItem,
  BranchStatusValue,
  BranchTypeValue,
  CreateBranchPayload,
  UpdateBranchPayload,
} from '../types';

export interface BranchFormProps {
  initialValues?: BranchItem | null;
  isEditMode?: boolean;
  isSubmitting?: boolean;
  serverError?: string | null;
  onCancel: () => void;
  onSubmit: (
    payload: CreateBranchPayload | UpdateBranchPayload,
    isDraftExit: boolean,
  ) => void;
}

const BRANCH_TYPE_OPTIONS: { id: BranchTypeValue; label: string }[] = [
  { id: 'flagship', label: 'Flagship' },
  { id: 'standard', label: 'Standard Salon' },
  { id: 'kiosk', label: 'Express Kiosk' },
];

const STATUS_OPTIONS: { label: string; value: BranchStatusValue }[] = [
  { label: 'Active', value: 'active' },
  { label: 'Draft', value: 'draft' },
  { label: 'Temporarily Closed', value: 'temporarily_closed' },
  { label: 'Permanently Closed', value: 'permanently_closed' },
];

function parseIsoDate(raw?: string): Date | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const [y, m, d] = raw.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseTimeString(raw?: string): SMSTimeValue | null {
  if (!raw || !/^\d{2}:\d{2}$/.test(raw)) return null;
  const [h, m] = raw.split(':').map(Number);
  if (h === undefined || m === undefined) return null;
  return { hours: h, minutes: m };
}

function formatTimeString(val: SMSTimeValue): string {
  return `${String(val.hours).padStart(2, '0')}:${String(val.minutes).padStart(2, '0')}`;
}

export function BranchForm({
  initialValues,
  isEditMode = false,
  isSubmitting = false,
  serverError,
  onCancel,
  onSubmit,
}: BranchFormProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const { isSuperAdmin, organisations, selectedOrganization, branches } = useBranch();

  const schema = useMemo(
    () => createBranchFormSchema({ isSuperAdmin, isEditMode }),
    [isSuperAdmin, isEditMode],
  );

  const defaultValues = useMemo(
    () => buildBranchFormDefaults(initialValues, selectedOrganization?.id ?? ''),
    [initialValues, selectedOrganization?.id],
  );

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<BranchFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  useEffect(() => {
    reset(buildBranchFormDefaults(initialValues, selectedOrganization?.id ?? ''));
  }, [initialValues, reset, selectedOrganization?.id]);

  const [codeChecking, setCodeChecking] = useState(false);
  const [codeCheckResult, setCodeCheckResult] = useState<{
    checkedCode: string;
    available: boolean;
    suggestedCode: string | null;
  } | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submittingTarget, setSubmittingTarget] = useState<'draft' | 'active' | null>(null);

  const watchedCode = useWatch({ control, name: 'code' });
  const watchedTargetOrgId = useWatch({ control, name: 'targetOrgId' });
  const watchedBranchType = useWatch({ control, name: 'branchType' });
  const watchedCoverImageUrl = useWatch({ control, name: 'coverImageUrl' });
  const watchedPhoneNumber = useWatch({ control, name: 'phoneNumber' });
  const watchedHours = useWatch({ control, name: 'businessHours' });
  const watchedStatus = useWatch({ control, name: 'status' });
  const coverPreviewSource = useResolvedImageSource(watchedCoverImageUrl);
  const isDevEnv = runtimeConfig.env === 'development';

  const trimmedCode = (watchedCode ?? '').trim().toUpperCase();
  const isUnchangedEditCode = Boolean(
    isEditMode && initialValues?.code && trimmedCode === initialValues.code.toUpperCase(),
  );
  const activeCodeResult =
    codeCheckResult && codeCheckResult.checkedCode === trimmedCode ? codeCheckResult : null;
  const codeAvailable: boolean | null =
    trimmedCode.length < 2
      ? null
      : isUnchangedEditCode
        ? true
        : activeCodeResult
          ? activeCodeResult.available
          : null;
  const suggestedCode = activeCodeResult?.suggestedCode ?? null;

  // Sync Super Admin default targetOrgId when organizations load
  useEffect(() => {
    if (!isEditMode && isSuperAdmin && selectedOrganization?.id && !watchedTargetOrgId) {
      setValue('targetOrgId', selectedOrganization.id);
    }
  }, [isEditMode, isSuperAdmin, selectedOrganization?.id, setValue, watchedTargetOrgId]);

  // Debounced live branch code availability check (GET /branches/check-code)
  useEffect(() => {
    if (trimmedCode.length < 2 || isUnchangedEditCode) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        setCodeChecking(true);
        const res = await branchApi.checkCode(
          trimmedCode,
          isSuperAdmin ? watchedTargetOrgId : undefined,
        );
        if (cancelled) return;
        setCodeCheckResult({
          checkedCode: trimmedCode,
          available: res.available,
          suggestedCode: res.suggestedCode,
        });
        if (!res.available) {
          setError('code', {
            type: 'manual',
            message: `Branch code "${trimmedCode}" is already taken.`,
          });
        } else {
          clearErrors('code');
        }
      } catch {
        // Leave codeAvailable null when check fails so user isn't blocked offline
      } finally {
        if (!cancelled) {
          setCodeChecking(false);
        }
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    clearErrors,
    isSuperAdmin,
    isUnchangedEditCode,
    setError,
    trimmedCode,
    watchedTargetOrgId,
  ]);

  const handlePickCoverImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.82,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      setUploadingImage(true);
      const uploaded = await branchApi.uploadCoverImage({
        uri: asset.uri,
        name: asset.fileName ?? `branch-cover-${Date.now()}.jpg`,
        type: asset.mimeType ?? 'image/jpeg',
      });
      setValue('coverImageUrl', uploaded.url, { shouldDirty: true });
      showToast({
        variant: 'success',
        title: 'Cover Uploaded',
        message: 'Branch cover image uploaded successfully.',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Upload Failed',
        message: normalizeApiError(err).message,
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const copyMondayHoursToWeekdays = () => {
    const current = watchedHours ?? [];
    const monday = current.find((h) => h.dayOfWeek === 1);
    if (!monday) return;
    const next = current.map((h) =>
      h.dayOfWeek >= 1 && h.dayOfWeek <= 5
        ? {
            ...h,
            isOpen: monday.isOpen,
            openTime: monday.openTime,
            closeTime: monday.closeTime,
          }
        : h,
    );
    setValue('businessHours', next, { shouldDirty: true, shouldValidate: true });
    showToast({
      variant: 'success',
      title: 'Hours Copied',
      message: 'Monday schedule copied to all weekdays.',
    });
  };

  const submitWithStatus = (targetStatus: BranchStatusValue) => {
    const activeTarget: 'draft' | 'active' = targetStatus === 'draft' ? 'draft' : 'active';
    setSubmittingTarget(activeTarget);
    return handleSubmit(
      (values) => {
        if (codeAvailable === false) {
          setSubmittingTarget(null);
          setError('code', {
            type: 'manual',
            message: `Branch code "${values.code.trim().toUpperCase()}" is already taken.`,
          });
          showToast({
            variant: 'error',
            title: 'Branch Code Taken',
            message: 'Please choose an available branch code.',
          });
          return;
        }
        const payload = mapBranchFormToPayload(values, {
          targetStatus,
          isEditMode,
          isSuperAdmin,
        });
        onSubmit(payload, targetStatus === 'draft');
      },
      () => {
        setSubmittingTarget(null);
        showToast({
          variant: 'error',
          title: 'Validation Error',
          message: 'Please fix validation errors before proceeding.',
        });
      },
    )();
  };

  const isDraftSaving = isSubmitting && submittingTarget === 'draft';
  const isPrimarySaving = isSubmitting && submittingTarget !== 'draft';

  return (
    <View style={styles.root}>
      {serverError ? (
        <View
          testID="branch-form-server-error"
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
          <Text style={{ flex: 1, color: theme.colors.danger, fontSize: 13 }}>
            {serverError}
          </Text>
        </View>
      ) : null}

      {/* SECTION 1: PROFILE & IDENTITY */}
      <SMSCard variant="elevated">
        <View style={styles.sectionHeader}>
          <Building2 size={18} color={theme.colors.primary} />
          <View style={styles.sectionTitleWrap}>
            <Text style={{ color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
              Profile & Identity
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Branch name, unique code, operational tier and cover image
            </Text>
          </View>
        </View>

        <View style={styles.fields}>
          {isSuperAdmin && !isEditMode ? (
            <Controller
              control={control}
              name="targetOrgId"
              render={({ field }) => (
                <SelectField
                  testID="branch-form-org-select"
                  label="Target Organization"
                  required
                  searchable
                  placeholder="Select Target Organization..."
                  options={organisations.map((org) => ({
                    label: `${org.name} (${org.slug ? `@${org.slug}` : org.id.slice(0, 8)})`,
                    value: org.id,
                  }))}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.targetOrgId?.message}
                />
              )}
            />
          ) : null}

          <Controller
            control={control}
            name="name"
            render={({ field }) => (
              <SMSInput
                testID="branch-form-name-input"
                label="Branch name"
                required
                placeholder="e.g. Indiranagar Flagship Salon & Spa"
                value={field.value}
                onChangeText={(txt) => field.onChange(txt.slice(0, 150))}
                maxLength={150}
                error={errors.name?.message}
              />
            )}
          />

          <View style={styles.codeBlock}>
            <View style={styles.codeStatusRow}>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                Code Availability
              </Text>
              {codeChecking ? (
                <View style={styles.inlineStatus}>
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>Checking...</Text>
                </View>
              ) : codeAvailable === true ? (
                <View style={styles.inlineStatus}>
                  <Check size={14} color={theme.colors.success} />
                  <Text style={{ color: theme.colors.success, fontSize: 12, fontWeight: '700' }}>
                    Available
                  </Text>
                </View>
              ) : null}
            </View>

            <Controller
              control={control}
              name="code"
              render={({ field }) => (
                <SMSInput
                  testID="branch-form-code-input"
                  label="Branch code"
                  required
                  placeholder="e.g. BLR-01"
                  autoCapitalize="characters"
                  value={field.value}
                  onChangeText={(txt) => field.onChange(txt.toUpperCase().slice(0, 20))}
                  maxLength={20}
                  error={errors.code?.message}
                />
              )}
            />

            {codeAvailable === false && suggestedCode ? (
              <View
                style={[
                  styles.suggestionBanner,
                  {
                    backgroundColor: theme.colors.dangerSoft,
                    borderColor: theme.colors.danger,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <Text style={{ flex: 1, color: theme.colors.danger, fontSize: 12 }}>
                  Suggestion available:
                </Text>
                <SMSButton
                  testID="branch-use-suggested-code-button"
                  title={`Use ${suggestedCode}`}
                  size="sm"
                  variant="primary"
                  leftIcon={<Sparkles size={13} color="#FFFFFF" />}
                  onPress={() => {
                    setValue('code', suggestedCode, { shouldValidate: true });
                    setCodeCheckResult({
                      checkedCode: suggestedCode.trim().toUpperCase(),
                      available: true,
                      suggestedCode: null,
                    });
                    clearErrors('code');
                  }}
                />
              </View>
            ) : null}
          </View>

          <Text style={{ color: theme.colors.textPrimary, fontSize: 13, fontWeight: '600' }}>
            Branch operational tier
          </Text>
          <View style={styles.tierRow}>
            {BRANCH_TYPE_OPTIONS.map((opt) => {
              const selected = watchedBranchType === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  testID={`branch-type-${opt.id}`}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => setValue('branchType', opt.id, { shouldValidate: true })}
                  style={[
                    styles.tierPill,
                    {
                      borderColor: selected ? theme.colors.primary : theme.colors.border,
                      backgroundColor: selected ? theme.colors.primarySoft : theme.colors.input,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      color: selected ? theme.colors.primary : theme.colors.textSecondary,
                      fontSize: 12,
                      fontWeight: selected ? '700' : '600',
                    }}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Cover Image Upload */}
          <View style={styles.coverUploadSection}>
            <View style={styles.coverLabelRow}>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 13, fontWeight: '600' }}>
                Cover photo
              </Text>
              {isDevEnv ? (
                <SMSButton
                  testID="branch-shuffle-cover-button"
                  title="Shuffle Random Photo"
                  size="sm"
                  variant="ghost"
                  leftIcon={<Shuffle size={13} color={theme.colors.primary} />}
                  onPress={() => {
                    const randomUrl = getRandomPicsumUrl(null, 1200, 800);
                    setValue('coverImageUrl', randomUrl, { shouldDirty: true });
                    showToast({
                      variant: 'success',
                      title: 'Random Photo Applied',
                      message: 'Random salon photo applied.',
                    });
                  }}
                />
              ) : null}
            </View>
            {coverPreviewSource ? (
              <View
                style={[
                  styles.coverPreviewBox,
                  { borderColor: theme.colors.border, borderRadius: theme.radius.md },
                ]}
              >
                <Image
                  source={coverPreviewSource}
                  contentFit="cover"
                  style={styles.coverPreviewImg}
                />
                <View style={styles.coverPreviewActions}>
                  <SMSButton
                    title="Replace"
                    size="sm"
                    variant="secondary"
                    loading={uploadingImage}
                    onPress={() => {
                      void handlePickCoverImage();
                    }}
                  />
                  <SMSButton
                    title="Remove"
                    size="sm"
                    variant="ghost"
                    leftIcon={<Trash2 size={14} color={theme.colors.danger} />}
                    onPress={() => setValue('coverImageUrl', '')}
                  />
                </View>
              </View>
            ) : (
              <SMSButton
                title="Upload Cover Photo"
                variant="outline"
                loading={uploadingImage}
                leftIcon={<ImagePlus size={16} color={theme.colors.primary} />}
                onPress={() => {
                  void handlePickCoverImage();
                }}
              />
            )}
          </View>

          <Controller
            control={control}
            name="launchedAt"
            render={({ field }) => (
              <DatePickerField
                testID="branch-form-launch-date"
                label="Launch date (optional)"
                placeholder="Select launch date"
                value={parseIsoDate(field.value)}
                onChange={(date) => field.onChange(formatIsoDate(date))}
                error={errors.launchedAt?.message}
              />
            )}
          />

          {!isEditMode && branches.length > 0 ? (
            <Controller
              control={control}
              name="copySettingsFromBranchId"
              render={({ field }) => (
                <SelectField
                  testID="branch-form-inherit-select"
                  label="Inherit settings from branch"
                  searchable
                  placeholder="Start fresh (None)"
                  options={[
                    { label: 'Start fresh (None)', value: '' },
                    ...branches.map((b) => ({
                      label: `${b.name} (${b.code ?? ''})`,
                      value: b.id,
                    })),
                  ]}
                  value={field.value ?? ''}
                  onChange={field.onChange}
                />
              )}
            />
          ) : null}

          {isEditMode ? (
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <SelectField
                  testID="branch-form-status-select"
                  label="Branch Status"
                  options={STATUS_OPTIONS}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          ) : null}
        </View>
      </SMSCard>

      {/* SECTION 2: ADDRESS & LOCATION */}
      <SMSCard variant="elevated">
        <View style={styles.sectionHeader}>
          <MapPin size={18} color={theme.colors.primary} />
          <View style={styles.sectionTitleWrap}>
            <Text style={{ color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
              Address & Location
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Physical salon location printed on customer receipts and bookings
            </Text>
          </View>
        </View>

        <View style={styles.fields}>
          <Controller
            control={control}
            name="addressLine1"
            render={({ field }) => (
              <SMSInput
                testID="branch-form-address1-input"
                label="Address Line 1 (Street / Building)"
                placeholder="e.g. 100 Feet Road, HAL 2nd Stage"
                value={field.value}
                onChangeText={(txt) => field.onChange(txt.slice(0, 150))}
                maxLength={150}
              />
            )}
          />
          <Controller
            control={control}
            name="addressLine2"
            render={({ field }) => (
              <SMSInput
                label="Address Line 2 (Suite / Floor)"
                placeholder="e.g. 2nd Floor, Suite 402"
                value={field.value}
                onChangeText={(txt) => field.onChange(txt.slice(0, 150))}
                maxLength={150}
              />
            )}
          />
          <Controller
            control={control}
            name="landmark"
            render={({ field }) => (
              <SMSInput
                label="Landmark"
                placeholder="e.g. Opposite Sony Center"
                value={field.value}
                onChangeText={(txt) => field.onChange(txt.slice(0, 100))}
                maxLength={100}
              />
            )}
          />
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Controller
                control={control}
                name="city"
                render={({ field }) => (
                  <SMSInput
                    testID="branch-form-city-input"
                    label="City"
                    placeholder="e.g. Bengaluru"
                    value={field.value}
                    onChangeText={(txt) => field.onChange(txt.slice(0, 50))}
                  />
                )}
              />
            </View>
            <View style={styles.col}>
              <Controller
                control={control}
                name="state"
                render={({ field }) => (
                  <SMSInput
                    testID="branch-form-state-input"
                    label="State / Province"
                    placeholder="e.g. Karnataka"
                    value={field.value}
                    onChangeText={(txt) => field.onChange(txt.slice(0, 50))}
                  />
                )}
              />
            </View>
          </View>
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Controller
                control={control}
                name="postalCode"
                render={({ field }) => (
                  <SMSInput
                    testID="branch-form-postal-input"
                    label="Postal / PIN Code"
                    placeholder="e.g. 560038"
                    value={field.value}
                    onChangeText={(txt) => field.onChange(txt.slice(0, 10))}
                  />
                )}
              />
            </View>
            <View style={styles.col}>
              <Controller
                control={control}
                name="countryCode"
                render={({ field }) => (
                  <SMSInput
                    label="Country Code"
                    placeholder="IN"
                    autoCapitalize="characters"
                    value={field.value}
                    onChangeText={(txt) => field.onChange(txt.toUpperCase().slice(0, 2))}
                    maxLength={2}
                  />
                )}
              />
            </View>
          </View>
          <Controller
            control={control}
            name="mapsUrl"
            render={({ field }) => (
              <SMSInput
                label="Google Maps URL (optional)"
                placeholder="https://maps.google.com/..."
                autoCapitalize="none"
                keyboardType="url"
                value={field.value}
                onChangeText={(txt) => field.onChange(txt.slice(0, 500))}
              />
            )}
          />
        </View>
      </SMSCard>

      {/* SECTION 3: CONTACT & COMMUNICATION */}
      <SMSCard variant="elevated">
        <View style={styles.sectionHeader}>
          <Phone size={18} color={theme.colors.primary} />
          <View style={styles.sectionTitleWrap}>
            <Text style={{ color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
              Contact & Communication
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Customer phone line, WhatsApp booking number & public email
            </Text>
          </View>
        </View>

        <View style={styles.fields}>
          <View style={styles.twoCol}>
            <View style={styles.countryCodeCol}>
              <Controller
                control={control}
                name="phoneCountryCode"
                render={({ field }) => (
                  <SMSInput
                    label="Code"
                    placeholder="+91"
                    value={field.value}
                    onChangeText={(txt) => field.onChange(txt.slice(0, 5))}
                    maxLength={5}
                  />
                )}
              />
            </View>
            <View style={styles.phoneCol}>
              <Controller
                control={control}
                name="phoneNumber"
                render={({ field }) => (
                  <SMSInput
                    testID="branch-form-phone-input"
                    label="Phone Number"
                    placeholder="e.g. 9876543210"
                    keyboardType="phone-pad"
                    value={field.value}
                    onChangeText={(txt) => field.onChange(txt.slice(0, 15))}
                    maxLength={15}
                  />
                )}
              />
            </View>
          </View>

          <View style={styles.whatsappHeader}>
            <Text style={{ color: theme.colors.textPrimary, fontSize: 13, fontWeight: '600' }}>
              WhatsApp Booking Line
            </Text>
            {watchedPhoneNumber?.trim() ? (
              <Pressable
                onPress={() =>
                  setValue('whatsappNumber', watchedPhoneNumber.slice(0, 15), {
                    shouldDirty: true,
                  })
                }
              >
                <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: '700' }}>
                  Same as phone
                </Text>
              </Pressable>
            ) : null}
          </View>
          <Controller
            control={control}
            name="whatsappNumber"
            render={({ field }) => (
              <SMSInput
                placeholder="e.g. 9876543210"
                keyboardType="phone-pad"
                value={field.value}
                onChangeText={(txt) => field.onChange(txt.slice(0, 15))}
                maxLength={15}
              />
            )}
          />

          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <SMSInput
                testID="branch-form-email-input"
                label="Branch Public Email"
                placeholder="e.g. indiranagar@glowbeauty.in"
                autoCapitalize="none"
                keyboardType="email-address"
                value={field.value}
                onChangeText={(txt) => field.onChange(txt.slice(0, 100))}
                error={errors.email?.message}
              />
            )}
          />
        </View>
      </SMSCard>

      {/* SECTION 4: WEEKLY BUSINESS HOURS */}
      <SMSCard variant="elevated">
        <View style={styles.hoursHeader}>
          <View style={styles.sectionHeaderNoMargin}>
            <Clock size={18} color={theme.colors.primary} />
            <View style={styles.sectionTitleWrap}>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
                Weekly Business Hours
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                Operational slots for public bookings & stylist shifts
              </Text>
            </View>
          </View>
          <SMSButton
            testID="branch-copy-monday-hours-button"
            title="Copy Monday to weekdays"
            size="sm"
            variant="secondary"
            leftIcon={<Copy size={13} color={theme.colors.primary} />}
            onPress={copyMondayHoursToWeekdays}
          />
        </View>

        <View style={styles.hoursList}>
          {(watchedHours ?? []).map((day, idx) => {
            const closeErr = errors.businessHours?.[idx]?.closeTime?.message;
            return (
              <View
                key={day.dayOfWeek}
                style={[
                  styles.dayCard,
                  {
                    backgroundColor: day.isOpen ? theme.colors.surface : theme.colors.input,
                    borderColor: closeErr ? theme.colors.danger : theme.colors.borderSubtle,
                    borderRadius: theme.radius.md,
                    opacity: day.isOpen ? 1 : 0.78,
                  },
                ]}
              >
                <View style={styles.dayTopRow}>
                  <Text style={{ color: theme.colors.textPrimary, fontSize: 13, fontWeight: '700' }}>
                    {day.label}
                  </Text>
                  <View style={styles.daySwitchWrap}>
                    <SMSBadge
                      label={day.isOpen ? 'Open' : 'Closed'}
                      variant={day.isOpen ? 'success' : 'neutral'}
                      size="sm"
                    />
                    <SMSSwitch
                      value={day.isOpen}
                      onValueChange={(checked) => {
                        const updated = [...(watchedHours ?? [])];
                        updated[idx] = { ...day, isOpen: checked };
                        setValue('businessHours', updated, { shouldDirty: true, shouldValidate: true });
                      }}
                    />
                  </View>
                </View>

                {day.isOpen ? (
                  <View style={styles.timePair}>
                    <View style={styles.col}>
                      <TimeField
                        label="Open"
                        startHour={0}
                        endHour={23}
                        minuteStep={30}
                        value={parseTimeString(day.openTime)}
                        onChange={(timeVal) => {
                          const updated = [...(watchedHours ?? [])];
                          updated[idx] = { ...day, openTime: formatTimeString(timeVal) };
                          setValue('businessHours', updated, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                        }}
                      />
                    </View>
                    <View style={styles.col}>
                      <TimeField
                        label="Close"
                        startHour={0}
                        endHour={23}
                        minuteStep={30}
                        value={parseTimeString(day.closeTime)}
                        onChange={(timeVal) => {
                          const updated = [...(watchedHours ?? [])];
                          updated[idx] = { ...day, closeTime: formatTimeString(timeVal) };
                          setValue('businessHours', updated, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                        }}
                        error={closeErr}
                      />
                    </View>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </SMSCard>

      {/* FOOTER ACTIONS */}
      <View style={styles.footerActions}>
        <SMSButton
          title={isEditMode ? 'Cancel' : 'Back'}
          variant="outline"
          disabled={isSubmitting}
          onPress={onCancel}
          fullWidth
        />
        {!isEditMode ? (
          <SMSButton
            testID="branch-form-save-draft-button"
            title={isDraftSaving ? 'Saving draft...' : 'Save as draft'}
            variant="secondary"
            loading={isDraftSaving}
            disabled={isSubmitting}
            onPress={() => {
              void submitWithStatus('draft');
            }}
            fullWidth
          />
        ) : null}
        <SMSButton
          testID="branch-form-submit-button"
          title={
            isPrimarySaving
              ? 'Saving...'
              : isEditMode
                ? 'Save all changes'
                : 'Create branch location'
          }
          variant="primary"
          loading={isPrimarySaving}
          disabled={isSubmitting}
          onPress={() => {
            void submitWithStatus(isEditMode ? watchedStatus : 'active');
          }}
          fullWidth
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 14, paddingBottom: 24 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderWidth: 1 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  sectionHeaderNoMargin: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionTitleWrap: { flex: 1 },
  fields: { gap: 12 },
  codeBlock: { gap: 6 },
  codeStatusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  inlineStatus: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  suggestionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderWidth: 1,
  },
  tierRow: { flexDirection: 'row', gap: 8 },
  tierPill: {
    flex: 1,
    minHeight: 42,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  coverUploadSection: { gap: 8 },
  coverLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  coverPreviewBox: { borderWidth: 1, overflow: 'hidden', padding: 10, gap: 10 },
  coverPreviewImg: { width: '100%', height: 140, borderRadius: 10 },
  coverPreviewActions: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
  twoCol: { flexDirection: 'row', gap: 10 },
  col: { flex: 1 },
  countryCodeCol: { width: 96 },
  phoneCol: { flex: 1 },
  whatsappHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hoursHeader: { gap: 10, marginBottom: 14 },
  hoursList: { gap: 10 },
  dayCard: { padding: 12, borderWidth: 1, gap: 10 },
  dayTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  daySwitchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timePair: { flexDirection: 'row', gap: 10 },
  footerActions: { gap: 10, marginTop: 4 },
});
