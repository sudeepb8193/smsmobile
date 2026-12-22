import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import {
  AlertTriangle,
  Camera,
  ImagePlus,
  Package,
  Plus,
  Shuffle,
  Trash2,
} from 'lucide-react-native';
import { runtimeConfig } from '@/config';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { SMSDatePicker, SMSDropdown, SMSSearchInput } from '@/components/forms';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSIconButton,
  SMSInput,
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
import { servicePackagesApi } from '../api/servicePackages.api';
import { useServicePackageMutations } from '../hooks/useServicePackages';
import type {
  PackageLookupBranch,
  PackageLookupService,
  PackageStatus,
  PackageUsageLimitType,
  PackageValidityType,
  ServicePackageRecord,
} from '../types';
import {
  computeDraftPackageMetrics,
  formatCurrency,
  formatDurationMinutes,
  MAX_PACKAGE_PRICE,
  MAX_SESSION_QUANTITY,
  MAX_VALIDITY_DAYS,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  toIsoDateString,
  validateDecimalAmount,
  validatePositiveInt,
} from '../utils/packageValidation';
import { PackageSavingsBadge } from './PackageSavingsBadge';

export interface PackageCreateFormProps {
  onCancel?: () => void;
  onSuccess?: (created: ServicePackageRecord) => void;
}

const STATUS_OPTIONS: readonly { value: PackageStatus; label: string }[] = [
  { value: 'active', label: 'Active (Sellable)' },
  { value: 'inactive', label: 'Inactive Draft' },
];

const VALIDITY_OPTIONS: readonly { value: PackageValidityType; label: string }[] =
  [
    { value: 'days_from_purchase', label: 'Days from Purchase Date' },
    { value: 'fixed_date', label: 'Fixed Calendar Expiration Date' },
  ];

export function PackageCreateForm({
  onCancel,
  onSuccess,
}: PackageCreateFormProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const mutations = useServicePackageMutations();
  const isDev = runtimeConfig.env === 'development';

  const [services, setServices] = useState<PackageLookupService[]>([]);
  const [branches, setBranches] = useState<PackageLookupBranch[]>([]);
  const [loadingLookups, setLoadingLookups] = useState(true);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const [usageLimitType, setUsageLimitType] =
    useState<PackageUsageLimitType>('fixed_count');
  const [items, setItems] = useState<
    { serviceId: string; quantityIncluded: string | number | null }[]
  >([]);
  const [serviceSearch, setServiceSearch] = useState('');

  const [packagePriceAmount, setPackagePriceAmount] = useState('');
  const [validityType, setValidityType] =
    useState<PackageValidityType>('days_from_purchase');
  const [validityDays, setValidityDays] = useState('90');
  const [fixedExpiryDate, setFixedExpiryDate] = useState<Date | null>(null);
  const [availableEverywhere, setAvailableEverywhere] = useState(true);
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
  const [status, setStatus] = useState<PackageStatus>('active');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const resolvedImageSource = useResolvedImageSource(imageUrl);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [svcList, branchList] = await Promise.all([
          servicePackagesApi.lookupServices({ status: 'active', limit: 100 }),
          servicePackagesApi.lookupBranches(),
        ]);
        if (!active) return;
        const normalizedSvcs = Array.isArray(svcList) ? svcList : [];
        const normalizedBranches = Array.isArray(branchList) ? branchList : [];
        setServices(normalizedSvcs);
        setBranches(normalizedBranches);
        setSelectedBranchIds(normalizedBranches.map((b) => b.id));
      } finally {
        if (active) setLoadingLookups(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!name.trim()) return;
    const targetSlug = slug.trim() || name.trim();
    const timer = setTimeout(() => {
      void servicePackagesApi
        .checkSlug(targetSlug)
        .then((res) => setSlugAvailable(res?.available ?? null))
        .catch(() => setSlugAvailable(null));
    }, 300);
    return () => clearTimeout(timer);
  }, [name, slug]);

  const servicesMap = useMemo(
    () => new Map(services.map((s) => [s.id, s])),
    [services],
  );

  const metrics = useMemo(
    () =>
      computeDraftPackageMetrics({
        items,
        servicesMap,
        packagePriceAmount: packagePriceAmount || 0,
        usageLimitType,
      }),
    [items, servicesMap, packagePriceAmount, usageLimitType],
  );

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    const chosenIds = new Set(items.map((i) => i.serviceId));
    return services.filter(
      (s) =>
        !chosenIds.has(s.id) &&
        (!q ||
          s.name.toLowerCase().includes(q) ||
          (s.category?.name || '').toLowerCase().includes(q)),
    );
  }, [services, items, serviceSearch]);

  const handlePickedAsset = async (picked: PickedImageAsset | null) => {
    if (!picked) return;
    const localFile: LocalMediaFile = {
      uri: picked.uri,
      name: picked.fileName,
      type: picked.mimeType,
    };
    try {
      setIsUploadingImage(true);
      const uploaded = await uploadMedia(localFile, 'service-packages');
      setImageUrl(uploaded.url || uploaded.fileUrl);
    } catch {
      showToast({
        message: 'Failed to process selected image',
        variant: 'error',
      });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleAddService = (svc: PackageLookupService) => {
    setItems((prev) => [
      ...prev,
      {
        serviceId: svc.id,
        quantityIncluded: usageLimitType === 'fixed_count' ? '1' : null,
      },
    ]);
  };

  const handleUsageModeChange = (mode: PackageUsageLimitType) => {
    setUsageLimitType(mode);
    setItems((prev) =>
      prev.map((i) => ({
        ...i,
        quantityIncluded:
          mode === 'fixed_count'
            ? String(Math.max(1, Number(i.quantityIncluded || 1)))
            : null,
      })),
    );
  };

  const handleSubmit = async () => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Package name is required';

    const priceErr = validateDecimalAmount(packagePriceAmount, {
      required: true,
      min: 0.01,
      max: MAX_PACKAGE_PRICE,
      label: 'Package catalog price',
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

    if (nextErrors.name) {
      showToast({ message: nextErrors.name, variant: 'error' });
      return;
    }
    if (items.length === 0) {
      showToast({
        message: 'Add at least one service to the package',
        variant: 'error',
      });
      return;
    }
    if (usageLimitType === 'fixed_count') {
      for (const item of items) {
        const qtyErr = validatePositiveInt(item.quantityIncluded, {
          required: true,
          min: 1,
          max: MAX_SESSION_QUANTITY,
          label: 'Included session count',
        });
        if (qtyErr) {
          showToast({ message: qtyErr, variant: 'error' });
          return;
        }
      }
    }
    if (priceErr) {
      showToast({ message: priceErr, variant: 'error' });
      return;
    }
    if (nextErrors.validityDays) {
      showToast({ message: nextErrors.validityDays, variant: 'error' });
      return;
    }
    if (validityType === 'fixed_date' && !fixedExpiryDate) {
      showToast({
        message: 'Select a fixed expiration calendar date',
        variant: 'error',
      });
      return;
    }
    if (
      !availableEverywhere &&
      status === 'active' &&
      selectedBranchIds.length === 0
    ) {
      showToast({
        message:
          'Select at least one branch or enable Available Everywhere',
        variant: 'error',
      });
      return;
    }

    try {
      const created = await mutations.createPackage.mutateAsync({
        name: name.trim(),
        ...(slug.trim() ? { slug: slug.trim() } : {}),
        description: description.trim() || null,
        packagePriceAmount: Number(packagePriceAmount),
        validityType,
        ...(validityType === 'days_from_purchase'
          ? { validityDays: Number(validityDays) }
          : { fixedExpiryDate: toIsoDateString(fixedExpiryDate!) }),
        usageLimitType,
        availableEverywhere,
        ...(!availableEverywhere ? { branchIds: selectedBranchIds } : {}),
        ...(imageUrl ? { imageUrl } : {}),
        status,
        items: items.map((i) => ({
          serviceId: i.serviceId,
          quantityIncluded:
            usageLimitType === 'fixed_count'
              ? Number(i.quantityIncluded)
              : null,
        })),
      });
      onSuccess?.(created);
    } catch {
      // Handled by mutation toast
    }
  };

  return (
    <View testID="package-create-form" style={styles.formStack}>
      {/* SECTION 1: IDENTITY & ARTWORK */}
      <SMSCard variant="elevated" style={styles.sectionCard}>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            fontWeight: theme.typography.fontWeights.bold,
            textTransform: 'uppercase',
          }}
        >
          1. Package Identity & Artwork
        </Text>

        <SMSInput
          testID="package-name-input"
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
          placeholder="e.g., Bridal Glow & Hair Spa Pack"
        />

        <SMSInput
          testID="package-slug-input"
          label="URL Slug (Optional)"
          maxLength={160}
          autoCapitalize="none"
          value={slug}
          onChangeText={setSlug}
          placeholder="auto-generated-from-name"
          helperText={
            name.trim() && slugAvailable !== null
              ? slugAvailable
                ? 'Slug is available'
                : 'Slug already exists; a unique suffix will be added'
              : 'Leave blank to generate automatically'
          }
        />

        <SMSTextarea
          testID="package-description-input"
          label="Description"
          maxLength={5000}
          showCharCount
          value={description}
          onChangeText={setDescription}
          placeholder="Describe included treatments, ideal customer profile, and redemption highlights..."
        />

        <View style={styles.artworkBlock}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.semibold,
            }}
          >
            Promotional Package Image (Optional)
          </Text>
          {imageUrl && resolvedImageSource ? (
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
                source={resolvedImageSource}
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
              loading={isUploadingImage}
              leftIcon={<ImagePlus size={14} color={theme.colors.primary} />}
              onPress={() =>
                void pickImageFromLibrary().then(handlePickedAsset)
              }
              style={styles.flex1}
            />
            <SMSButton
              title="Camera"
              variant="outline"
              size="sm"
              loading={isUploadingImage}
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
                onPress={() =>
                  setImageUrl(getRandomPicsumUrl(null, 800, 500))
                }
                style={styles.flex1}
              />
            ) : null}
          </View>
        </View>
      </SMSCard>

      {/* SECTION 2: SERVICES & QUANTITIES */}
      <SMSCard variant="elevated" style={styles.sectionCard}>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            fontWeight: theme.typography.fontWeights.bold,
            textTransform: 'uppercase',
          }}
        >
          2. Included Services & Session Limits
        </Text>

        <View style={styles.rowBtns}>
          <SMSButton
            testID="package-mode-fixed"
            title="Fixed Sessions"
            variant={usageLimitType === 'fixed_count' ? 'primary' : 'outline'}
            size="sm"
            onPress={() => handleUsageModeChange('fixed_count')}
            style={styles.flex1}
          />
          <SMSButton
            testID="package-mode-unlimited"
            title="Unlimited Validity"
            variant={
              usageLimitType === 'unlimited_within_validity'
                ? 'primary'
                : 'outline'
            }
            size="sm"
            onPress={() => handleUsageModeChange('unlimited_within_validity')}
            style={styles.flex1}
          />
        </View>

        <SMSSearchInput
          testID="package-service-search"
          value={serviceSearch}
          onChangeText={setServiceSearch}
          placeholder="Search active services to add..."
        />

        <View
          style={[
            styles.pickerList,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          {loadingLookups ? (
            <View style={styles.centerRow}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                Loading catalog services...
              </Text>
            </View>
          ) : filteredServices.length === 0 ? (
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 12,
                textAlign: 'center',
                padding: 14,
              }}
            >
              All active matching services are already selected.
            </Text>
          ) : (
            filteredServices.slice(0, 8).map((svc) => (
              <View
                key={svc.id}
                style={[
                  styles.pickerRow,
                  { borderBottomColor: theme.colors.borderSubtle },
                ]}
              >
                <View style={styles.flex1}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {svc.name}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {formatCurrency(svc.basePriceAmount)} •{' '}
                    {svc.baseDurationMinutes}m
                  </Text>
                </View>
                <SMSButton
                  testID={`package-add-svc-${svc.id}`}
                  title="Add"
                  variant="secondary"
                  size="sm"
                  leftIcon={<Plus size={12} color={theme.colors.primary} />}
                  onPress={() => handleAddService(svc)}
                />
              </View>
            ))
          )}
        </View>

        <View style={styles.selectedHeader}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            Selected Services ({items.length})
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Catalog Sum:{' '}
            <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
              {formatCurrency(metrics.catalogValueAmount)}
            </Text>
          </Text>
        </View>

        {items.length === 0 ? (
          <View
            style={[
              styles.emptySelected,
              {
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Package size={20} color={theme.colors.textMuted} />
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Pick services above to compose this package.
            </Text>
          </View>
        ) : (
          <View style={styles.selectedList}>
            {items.map((item) => {
              const svc = servicesMap.get(item.serviceId);
              return (
                <View
                  key={item.serviceId}
                  testID={`package-selected-svc-${item.serviceId}`}
                  style={[
                    styles.selectedCard,
                    {
                      backgroundColor: theme.colors.background,
                      borderColor: theme.colors.border,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  <View style={styles.flex1}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      {svc?.name}
                    </Text>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      {formatCurrency(svc?.basePriceAmount)} per session
                    </Text>
                  </View>

                  {usageLimitType === 'fixed_count' ? (
                    <View style={styles.qtyInputWrap}>
                      <SMSInput
                        testID={`package-qty-input-${item.serviceId}`}
                        keyboardType="number-pad"
                        maxLength={4}
                        value={String(item.quantityIncluded ?? '')}
                        onChangeText={(raw) => {
                          const val = sanitizeIntegerInput(raw);
                          setItems((prev) =>
                            prev.map((x) =>
                              x.serviceId === item.serviceId
                                ? { ...x, quantityIncluded: val }
                                : x,
                            ),
                          );
                        }}
                      />
                    </View>
                  ) : (
                    <SMSBadge label="Unlimited" variant="primary" size="sm" />
                  )}

                  <SMSIconButton
                    testID={`package-remove-svc-${item.serviceId}`}
                    accessibilityLabel="Remove service"
                    variant="outline"
                    onPress={() =>
                      setItems((prev) =>
                        prev.filter((x) => x.serviceId !== item.serviceId),
                      )
                    }
                    icon={<Trash2 size={14} color={theme.colors.danger} />}
                  />
                </View>
              );
            })}

            <View
              style={[
                styles.metricsSummary,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                Duration:{' '}
                {formatDurationMinutes(metrics.estimatedTotalDurationMinutes)}
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                {metrics.totalSessionsIncluded !== null
                  ? `${metrics.totalSessionsIncluded} total sessions`
                  : 'Unlimited usage'}
              </Text>
            </View>
          </View>
        )}
      </SMSCard>

      {/* SECTION 3: PRICING, VALIDITY & BRANCHES */}
      <SMSCard variant="elevated" style={styles.sectionCard}>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            fontWeight: theme.typography.fontWeights.bold,
            textTransform: 'uppercase',
          }}
        >
          3. Pricing, Validity & Branch Availability
        </Text>

        <SMSInput
          testID="package-price-input"
          label="Package Selling Price (₹)"
          required
          keyboardType="decimal-pad"
          maxLength={11}
          placeholder={
            metrics.catalogValueAmount > 0
              ? String(
                  Math.max(1, Math.round(metrics.catalogValueAmount * 0.85)),
                )
              : '1499.00'
          }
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
                    label: 'Package catalog price',
                  })
                : '',
            }));
          }}
          error={errors.packagePriceAmount || undefined}
        />

        <View style={styles.savingsRow}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Catalog Value:{' '}
            <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
              {formatCurrency(metrics.catalogValueAmount)}
            </Text>
          </Text>
          <PackageSavingsBadge metrics={metrics} />
        </View>

        {metrics.isCatalogLowerThanPackagePrice ? (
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
            <AlertTriangle size={15} color={theme.colors.warning} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.warning,
                fontSize: 11,
                lineHeight: 16,
              }}
            >
              Package selling price ({formatCurrency(metrics.packagePriceAmount)}) exceeds combined individual catalog value ({formatCurrency(metrics.catalogValueAmount)}).
            </Text>
          </View>
        ) : null}

        <SMSDropdown<PackageStatus>
          testID="package-status-select"
          label="Catalog Status"
          options={STATUS_OPTIONS}
          value={status}
          onChange={setStatus}
        />

        <SMSDropdown<PackageValidityType>
          testID="package-validity-type-select"
          label="Validity Rule Type"
          options={VALIDITY_OPTIONS}
          value={validityType}
          onChange={setValidityType}
        />

        {validityType === 'days_from_purchase' ? (
          <SMSInput
            testID="package-validity-days-input"
            label="Validity Period (Days)"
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
            testID="package-fixed-expiry-picker"
            label="Fixed Expiration Date"
            required
            minDate={new Date()}
            value={fixedExpiryDate}
            onChange={setFixedExpiryDate}
          />
        )}

        <View
          style={[
            styles.branchCardBox,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <SMSSwitch
            testID="package-available-everywhere-switch"
            label="Available Everywhere"
            description="Allow all active branches or restrict to selected branches"
            value={availableEverywhere}
            onValueChange={setAvailableEverywhere}
          />

          {!availableEverywhere ? (
            <View style={styles.branchToggles}>
              {branches.map((b) => {
                const checked = selectedBranchIds.includes(b.id);
                return (
                  <View
                    key={b.id}
                    style={[
                      styles.branchRowItem,
                      {
                        backgroundColor: theme.colors.card,
                        borderColor: theme.colors.border,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    <SMSSwitch
                      label={b.name}
                      value={checked}
                      onValueChange={(val) => {
                        setSelectedBranchIds((prev) =>
                          val ? [...prev, b.id] : prev.filter((id) => id !== b.id),
                        );
                      }}
                    />
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      </SMSCard>

      <View style={styles.footerRow}>
        {onCancel ? (
          <SMSButton
            testID="package-create-cancel-btn"
            title="Cancel"
            variant="outline"
            disabled={mutations.createPackage.isPending}
            onPress={onCancel}
            style={styles.flex1}
          />
        ) : null}
        <SMSButton
          testID="package-create-submit-btn"
          title="Create Service Package"
          variant="primary"
          loading={mutations.createPackage.isPending}
          onPress={() => void handleSubmit()}
          style={styles.flex1}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  formStack: { gap: 14 },
  sectionCard: { gap: 12 },
  artworkBlock: { gap: 8 },
  artworkPreview: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderWidth: 1,
    overflow: 'hidden',
  },
  rowBtns: { flexDirection: 'row', gap: 8 },
  flex1: { flex: 1 },
  pickerList: { borderWidth: 1, overflow: 'hidden' },
  centerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emptySelected: {
    padding: 18,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    gap: 6,
  },
  selectedList: { gap: 8 },
  selectedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderWidth: 1,
  },
  qtyInputWrap: { width: 72 },
  metricsSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 10,
    borderWidth: 1,
  },
  savingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderWidth: 1,
  },
  branchCardBox: { padding: 12, borderWidth: 1, gap: 10 },
  branchToggles: { gap: 8 },
  branchRowItem: { padding: 8, borderWidth: 1 },
  footerRow: { flexDirection: 'row', gap: 12 },
});
