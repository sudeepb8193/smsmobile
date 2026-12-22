import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Camera, ImagePlus, Info, Shuffle } from 'lucide-react-native';
import { runtimeConfig } from '@/config';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import {
  SMSButton,
  SMSInput,
  SMSModal,
  SMSSwitch,
  SMSTextarea,
} from '@/components/ui';
import {
  captureImageWithCamera,
  pickImageFromLibrary,
  type PickedImageAsset,
} from '@/services/camera';
import {
  getRandomPicsumUrl,
  uploadMedia,
  useResolvedImageSource,
  type LocalMediaFile,
} from '@/lib/media/mediaService';
import {
  useServicePackageDetailQuery,
  useServicePackageMutations,
} from '../hooks/useServicePackages';
import type {
  PackageStatus,
  PackageUsageLimitType,
  PackageValidityType,
  ServicePackageDetailRecord,
  ServicePackageRecord,
} from '../types';
import {
  MAX_PACKAGE_PRICE,
  MAX_VALIDITY_DAYS,
  parseIsoDate,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  toIsoDateString,
  validateDecimalAmount,
  validatePositiveInt,
} from '../utils/packageValidation';

const STATUS_OPTIONS: readonly { value: PackageStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const VALIDITY_OPTIONS: readonly { value: PackageValidityType; label: string }[] =
  [
    { value: 'days_from_purchase', label: 'Days from Purchase' },
    { value: 'fixed_date', label: 'Fixed Calendar Date' },
  ];

const USAGE_OPTIONS: readonly { value: PackageUsageLimitType; label: string }[] =
  [
    { value: 'fixed_count', label: 'Fixed Session Counts' },
    { value: 'unlimited_within_validity', label: 'Unlimited Within Validity' },
  ];

export interface PackageEditFormProps {
  pkg: ServicePackageDetailRecord;
  showActions?: boolean;
  onCancel?: () => void;
  onSuccess?: (updated: ServicePackageRecord) => void;
}

export function PackageEditForm({
  pkg,
  showActions = false,
  onCancel,
  onSuccess,
}: PackageEditFormProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const mutations = useServicePackageMutations();
  const isDev = runtimeConfig.env === 'development';

  const [name, setName] = useState(() => pkg.name || '');
  const [slug, setSlug] = useState(() => pkg.slug || '');
  const [description, setDescription] = useState(() => pkg.description || '');
  const [packagePriceAmount, setPackagePriceAmount] = useState(() =>
    String(pkg.packagePriceAmount ?? ''),
  );
  const [validityType, setValidityType] = useState<PackageValidityType>(
    () => pkg.validityType || 'days_from_purchase',
  );
  const [validityDays, setValidityDays] = useState(() =>
    String(pkg.validityDays ?? 90),
  );
  const [fixedExpiryDate, setFixedExpiryDate] = useState<Date | null>(() =>
    parseIsoDate(pkg.fixedExpiryDate),
  );
  const [usageLimitType, setUsageLimitType] = useState<PackageUsageLimitType>(
    () => pkg.usageLimitType || 'fixed_count',
  );
  const [convertExistingQuantitiesToOne, setConvertExistingQuantitiesToOne] =
    useState(false);
  const [status, setStatus] = useState<PackageStatus>(
    () => pkg.status || 'active',
  );
  const [imageUrl, setImageUrl] = useState(() => pkg.imageUrl || '');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const resolvedImage = useResolvedImageSource(imageUrl);
  const switchingUnlimitedToFixed =
    pkg.usageLimitType === 'unlimited_within_validity' &&
    usageLimitType === 'fixed_count';

  const handlePickedAsset = async (picked: PickedImageAsset | null) => {
    if (!picked) return;
    const localFile: LocalMediaFile = {
      uri: picked.uri,
      name: picked.fileName,
      type: picked.mimeType,
    };
    try {
      setUploadingImage(true);
      if (isDev) {
        const uploaded = await uploadMedia(localFile, 'service-packages');
        setImageUrl(uploaded.url || uploaded.fileUrl);
      } else {
        const fd = new FormData();
        fd.append('file', {
          uri: localFile.uri,
          name: localFile.name,
          type: localFile.type,
        } as unknown as Blob);
        const res = await mutations.uploadPackageMedia.mutateAsync({
          id: pkg.id,
          file: fd,
        });
        setImageUrl(res.imageUrl || res.url || localFile.uri);
      }
    } catch {
      showToast({ message: 'Failed to process image', variant: 'error' });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async () => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Package name is required';
    if (!slug.trim()) nextErrors.slug = 'URL slug is required';
    const priceErr = validateDecimalAmount(packagePriceAmount, {
      required: true,
      min: 0.01,
      max: MAX_PACKAGE_PRICE,
      label: 'Package price',
    });
    if (priceErr) nextErrors.packagePriceAmount = priceErr;
    if (validityType === 'days_from_purchase') {
      const daysErr = validatePositiveInt(validityDays, {
        required: true,
        min: 1,
        max: MAX_VALIDITY_DAYS,
        label: 'Validity days',
      });
      if (daysErr) nextErrors.validityDays = daysErr;
    }

    setErrors(nextErrors);
    const firstError = Object.values(nextErrors)[0];
    if (firstError) {
      showToast({ message: firstError, variant: 'error' });
      return;
    }
    if (validityType === 'fixed_date' && !fixedExpiryDate) {
      showToast({
        message: 'Select a fixed expiration date',
        variant: 'error',
      });
      return;
    }
    if (switchingUnlimitedToFixed && !convertExistingQuantitiesToOne) {
      showToast({
        message:
          'Confirm converting existing items to 1 session before switching to Fixed Count',
        variant: 'error',
      });
      return;
    }

    try {
      const updated = await mutations.updatePackage.mutateAsync({
        id: pkg.id,
        payload: {
          name: name.trim(),
          slug: slug.trim(),
          description: description.trim() || null,
          packagePriceAmount: Number(packagePriceAmount),
          validityType,
          ...(validityType === 'days_from_purchase'
            ? { validityDays: Number(validityDays) }
            : { fixedExpiryDate: toIsoDateString(fixedExpiryDate!) }),
          usageLimitType,
          ...(switchingUnlimitedToFixed
            ? { convertExistingQuantitiesToOne: true }
            : {}),
          imageUrl: imageUrl || null,
          status,
        },
      });
      onSuccess?.(updated);
    } catch {
      // Toast handled in mutation
    }
  };

  return (
    <View testID="package-edit-form" style={styles.form}>
      {(pkg.purchaseSummary?.active ?? 0) > 0 ? (
        <View
          style={[
            styles.infoBanner,
            {
              backgroundColor: theme.colors.primarySoft,
              borderColor: theme.colors.primaryBorder,
              borderRadius: theme.radius.xl,
            },
          ]}
        >
          <Info size={16} color={theme.colors.primary} />
          <Text
            style={{
              flex: 1,
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSizes.xs,
              lineHeight: 17,
            }}
          >
            This package has{' '}
            <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
              {pkg.purchaseSummary?.active}
            </Text>{' '}
            active customer purchase(s). Edits apply only to future purchases; existing purchases stay locked to their purchase snapshots.
          </Text>
        </View>
      ) : null}

      <SMSInput
        testID="package-edit-name-input"
        label="Package Name"
        required
        maxLength={150}
        value={name}
        onChangeText={(val) => {
          setName(val);
          if (errors.name && val.trim()) {
            setErrors((prev) => ({ ...prev, name: '' }));
          }
        }}
        error={errors.name || undefined}
      />

      <SMSInput
        testID="package-edit-slug-input"
        label="URL Slug"
        required
        maxLength={160}
        autoCapitalize="none"
        value={slug}
        onChangeText={(val) => {
          setSlug(val);
          if (errors.slug && val.trim()) {
            setErrors((prev) => ({ ...prev, slug: '' }));
          }
        }}
        error={errors.slug || undefined}
      />

      <SMSTextarea
        testID="package-edit-desc-input"
        label="Description"
        maxLength={5000}
        showCharCount
        value={description}
        onChangeText={setDescription}
      />

      <SMSInput
        testID="package-edit-price-input"
        label="Package Price (₹)"
        required
        keyboardType="decimal-pad"
        maxLength={11}
        value={packagePriceAmount}
        onChangeText={(raw) => {
          const val = sanitizeDecimalInput(raw);
          setPackagePriceAmount(val);
          setErrors((prev) => ({
            ...prev,
            packagePriceAmount: val
              ? validateDecimalAmount(val, {
                  required: true,
                  min: 0.01,
                  max: MAX_PACKAGE_PRICE,
                  label: 'Package price',
                })
              : '',
          }));
        }}
        error={errors.packagePriceAmount || undefined}
      />

      <SMSDropdown<PackageStatus>
        testID="package-edit-status-select"
        label="Status"
        options={STATUS_OPTIONS}
        value={status}
        onChange={setStatus}
      />

      <SMSDropdown<PackageValidityType>
        testID="package-edit-validity-type"
        label="Validity Type"
        options={VALIDITY_OPTIONS}
        value={validityType}
        onChange={setValidityType}
      />

      {validityType === 'days_from_purchase' ? (
        <SMSInput
          testID="package-edit-validity-days"
          label="Validity Days"
          required
          keyboardType="number-pad"
          maxLength={4}
          value={validityDays}
          onChangeText={(raw) => {
            const val = sanitizeIntegerInput(raw);
            setValidityDays(val);
            setErrors((prev) => ({
              ...prev,
              validityDays: val
                ? validatePositiveInt(val, {
                    required: true,
                    min: 1,
                    max: MAX_VALIDITY_DAYS,
                    label: 'Validity days',
                  })
                : '',
            }));
          }}
          error={errors.validityDays || undefined}
        />
      ) : (
        <SMSDatePicker
          testID="package-edit-fixed-expiry"
          label="Fixed Expiry Date"
          required
          value={fixedExpiryDate}
          onChange={setFixedExpiryDate}
        />
      )}

      <SMSDropdown<PackageUsageLimitType>
        testID="package-edit-usage-mode"
        label="Usage Limit Mode"
        options={USAGE_OPTIONS}
        value={usageLimitType}
        onChange={setUsageLimitType}
      />

      {switchingUnlimitedToFixed ? (
        <View
          style={[
            styles.warningBox,
            {
              backgroundColor: theme.colors.warningSoft,
              borderColor: theme.colors.warning,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <SMSSwitch
            testID="package-edit-convert-qty-switch"
            label="Convert Existing Items to 1 Session"
            description="Required when switching from Unlimited Within Validity to Fixed Session Counts"
            value={convertExistingQuantitiesToOne}
            onValueChange={setConvertExistingQuantitiesToOne}
          />
        </View>
      ) : null}

      <View style={styles.artworkBlock}>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.xs,
            fontWeight: theme.typography.fontWeights.semibold,
          }}
        >
          Promotional Artwork
        </Text>
        {imageUrl && resolvedImage ? (
          <View
            style={[
              styles.artworkPreview,
              {
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Image
              source={resolvedImage}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
            />
          </View>
        ) : null}
        <View style={styles.rowBtns}>
          <SMSButton
            title="Library"
            variant="outline"
            size="sm"
            loading={uploadingImage}
            leftIcon={<ImagePlus size={14} color={theme.colors.primary} />}
            onPress={() => void pickImageFromLibrary().then(handlePickedAsset)}
            style={styles.flex1}
          />
          <SMSButton
            title="Camera"
            variant="outline"
            size="sm"
            loading={uploadingImage}
            leftIcon={<Camera size={14} color={theme.colors.primary} />}
            onPress={() =>
              void captureImageWithCamera().then(handlePickedAsset)
            }
            style={styles.flex1}
          />
          {isDev ? (
            <SMSButton
              title="Sample"
              variant="secondary"
              size="sm"
              leftIcon={<Shuffle size={14} color={theme.colors.primary} />}
              onPress={() => setImageUrl(getRandomPicsumUrl(null, 800, 500))}
              style={styles.flex1}
            />
          ) : null}
        </View>
      </View>

      {showActions ? (
        <View style={styles.footerRow}>
          {onCancel ? (
            <SMSButton
              title="Cancel"
              variant="outline"
              disabled={mutations.updatePackage.isPending}
              onPress={onCancel}
              style={styles.flex1}
            />
          ) : null}
          <SMSButton
            testID="package-edit-save-btn"
            title="Save Changes"
            variant="primary"
            loading={mutations.updatePackage.isPending}
            onPress={() => void handleSubmit()}
            style={styles.flex1}
          />
        </View>
      ) : null}
    </View>
  );
}

export interface PackageEditModalProps {
  visible: boolean;
  packageId: string | null;
  onClose: () => void;
  onUpdated?: () => void;
}

export function PackageEditModal({
  visible,
  packageId,
  onClose,
  onUpdated,
}: PackageEditModalProps) {
  const {
    data: pkg,
    isLoading,
    isError,
    error,
    refetch,
  } = useServicePackageDetailQuery(visible && packageId ? packageId : undefined);

  if (!visible || !packageId) return null;

  return (
    <SMSModal
      testID="package-edit-modal"
      visible={visible}
      onClose={onClose}
      title="Edit Service Package"
    >
      {isLoading ? (
        <SMSLoading label="Loading service package..." />
      ) : isError || !pkg ? (
        <SMSErrorState
          message={
            normalizeApiError(error).message ||
            'Unable to load service package for editing.'
          }
          retryLabel="Retry"
          onRetry={() => void refetch()}
        />
      ) : (
        <PackageEditForm
          key={pkg.id}
          pkg={pkg}
          showActions
          onCancel={onClose}
          onSuccess={() => {
            onUpdated?.();
            onClose();
          }}
        />
      )}
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  warningBox: { padding: 12, borderWidth: 1 },
  artworkBlock: { gap: 8 },
  artworkPreview: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderWidth: 1,
    overflow: 'hidden',
  },
  rowBtns: { flexDirection: 'row', gap: 8 },
  footerRow: { flexDirection: 'row', gap: 12, paddingTop: 4 },
  flex1: { flex: 1 },
});
