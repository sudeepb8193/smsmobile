import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  ImagePlus,
  Info,
  Package,
  Shuffle,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react-native';
import { runtimeConfig } from '@/config';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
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
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import {
  SMSBadge,
  SMSButton,
  SMSInput,
  SMSModal,
  SMSSwitch,
  SMSTextarea,
} from '@/components/ui';
import { addonsApi } from '../api/addons.api';
import { useSearchCatalogProductsQuery } from '../hooks/useAddons';
import type {
  AddonDetailRecord,
  AddonRecord,
  AddonStatus,
  AddonType,
  CreateAddonPayload,
  UpdateAddonPayload,
} from '../types';
import {
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  slugifyAddonName,
  validateAddonDuration,
  validateAddonPrice,
} from '../utils/addonValidation';

export interface AddonFormModalProps {
  visible: boolean;
  onClose: () => void;
  addonType?: AddonType;
  initialData?: AddonRecord | AddonDetailRecord | null;
  isLoading?: boolean;
  onSubmit: (
    payload: CreateAddonPayload | UpdateAddonPayload,
  ) => Promise<unknown>;
}

const STATUS_OPTIONS: readonly { value: AddonStatus; label: string }[] = [
  { value: 'active', label: 'Active (Sellable)' },
  { value: 'inactive', label: 'Inactive (Hidden from new bookings)' },
];

interface AddonFormBodyProps {
  onClose: () => void;
  effectiveType: AddonType;
  initialData?: AddonRecord | AddonDetailRecord | null;
  isLoading: boolean;
  onSubmit: (
    payload: CreateAddonPayload | UpdateAddonPayload,
  ) => Promise<unknown>;
}

function AddonFormBody({
  onClose,
  effectiveType,
  initialData,
  isLoading,
  onSubmit,
}: AddonFormBodyProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const isDev = runtimeConfig.env === 'development';
  const isEdit = Boolean(initialData?.id);
  const isServiceAddon = effectiveType === 'service_addon';

  const [name, setName] = useState(() => initialData?.name || '');
  const [slug, setSlug] = useState(() => initialData?.slug || '');
  const [autoSlug, setAutoSlug] = useState(() => !isEdit);
  const [description, setDescription] = useState(
    () => initialData?.description || '',
  );
  const [imageUrl, setImageUrl] = useState(() => initialData?.imageUrl || '');
  const [priceAmount, setPriceAmount] = useState(() =>
    initialData?.priceAmount !== undefined && initialData?.priceAmount !== null
      ? String(initialData.priceAmount)
      : '',
  );
  const [durationMinutes, setDurationMinutes] = useState(() =>
    initialData?.durationMinutes !== undefined &&
    initialData?.durationMinutes !== null
      ? String(initialData.durationMinutes)
      : isServiceAddon
        ? '15'
        : '',
  );
  const [linkedProductId, setLinkedProductId] = useState(
    () => initialData?.linkedProductId || '',
  );
  const [onlineBookingEnabled, setOnlineBookingEnabled] = useState(() =>
    initialData ? Boolean(initialData.onlineBookingEnabled) : isServiceAddon,
  );
  const [status, setStatus] = useState<AddonStatus>(
    () => initialData?.status || 'active',
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [productSearch, setProductSearch] = useState('');
  const [debouncedProductSearch, setDebouncedProductSearch] = useState('');
  const [debouncedSlug, setDebouncedSlug] = useState(() =>
    slugifyAddonName(initialData?.slug || ''),
  );
  const [slugResult, setSlugResult] = useState<{
    slug: string;
    available: boolean | null;
    message: string;
  }>({ slug: '', available: null, message: '' });
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const resolvedImageSource = useResolvedImageSource(imageUrl);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedProductSearch(productSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [productSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSlug(slugifyAddonName(slug));
    }, 350);
    return () => clearTimeout(timer);
  }, [slug]);

  useEffect(() => {
    if (!debouncedSlug) return;
    let cancelled = false;
    addonsApi
      .checkSlug(debouncedSlug, initialData?.id)
      .then((res) => {
        if (cancelled) return;
        setSlugResult({
          slug: debouncedSlug,
          available: Boolean(res?.available),
          message: res?.available
            ? 'Slug is available'
            : 'Slug is already used by an active add-on',
        });
      })
      .catch(() => {
        if (!cancelled) {
          setSlugResult({ slug: debouncedSlug, available: null, message: '' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSlug, initialData?.id]);

  const { data: productSearchData, isLoading: loadingProducts } =
    useSearchCatalogProductsQuery(debouncedProductSearch, {
      enabled: !isServiceAddon,
    });

  const slugState = useMemo(() => {
    if (!slug || !debouncedSlug) {
      return { checking: false, available: null, message: '' };
    }
    if (slugResult.slug !== debouncedSlug) {
      return { checking: true, available: null, message: '' };
    }
    return {
      checking: false,
      available: slugResult.available,
      message: slugResult.message,
    };
  }, [debouncedSlug, slug, slugResult]);

  const catalogAvailable = Boolean(productSearchData?.available);
  const catalogProducts = useMemo(
    () =>
      Array.isArray(productSearchData?.items) ? productSearchData.items : [],
    [productSearchData],
  );

  const productOptions = useMemo(() => {
    const opts = [
      {
        value: '',
        label: 'No linked catalog product (Service-only product upsell)',
      },
      ...catalogProducts.map((p) => ({
        value: p.id,
        label: p.sku ? `${p.name} (${p.sku})` : p.name,
      })),
    ];
    if (
      linkedProductId &&
      !opts.some((o) => o.value === linkedProductId)
    ) {
      opts.push({
        value: linkedProductId,
        label: initialData?.linkedProduct?.name
          ? `${initialData.linkedProduct.name}${
              initialData.linkedProduct.status === 'discontinued'
                ? ' [Discontinued]'
                : ''
            }`
          : `Linked Product (${linkedProductId.slice(0, 8)}...)`,
      });
    }
    return opts;
  }, [catalogProducts, initialData, linkedProductId]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (autoSlug) {
      setSlug(slugifyAddonName(val));
    }
    setErrors((prev) => ({ ...prev, name: '' }));
  };

  const handleSlugChange = (val: string) => {
    setAutoSlug(false);
    setSlug(slugifyAddonName(val));
    setErrors((prev) => ({ ...prev, slug: '' }));
  };

  const handlePickedAsset = async (asset: PickedImageAsset | null) => {
    if (!asset) return;
    try {
      setIsUploadingImage(true);
      const localFile: LocalMediaFile = {
        uri: asset.uri,
        name: asset.fileName || `addon-${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      };
      const uploaded = await uploadMedia(localFile, 'addons');
      setImageUrl(uploaded.url || uploaded.fileUrl);
      showToast({ message: 'Image uploaded', variant: 'success' });
    } catch (err) {
      showToast({
        message: normalizeApiError(err).message || 'Failed to upload image',
        variant: 'error',
      });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Add-on name is required';
    if (!slug.trim()) next.slug = 'Slug is required';
    if (slugState.available === false) {
      next.slug = 'This slug is already in use';
    }
    const priceErr = validateAddonPrice(priceAmount);
    if (priceErr) next.priceAmount = priceErr;

    if (isServiceAddon) {
      const durErr = validateAddonDuration(durationMinutes, true);
      if (durErr) next.durationMinutes = durErr;
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    const payload: CreateAddonPayload | UpdateAddonPayload = {
      ...(!isEdit ? { addonType: effectiveType } : {}),
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim() || null,
      imageUrl: imageUrl.trim() || null,
      priceAmount: Number(priceAmount),
      onlineBookingEnabled: Boolean(onlineBookingEnabled),
      status,
      ...(isServiceAddon
        ? { durationMinutes: Number(durationMinutes) }
        : { linkedProductId: linkedProductId || null }),
    };

    try {
      await onSubmit(payload);
    } catch {
      // Mutation toast handles API errors
    }
  };

  const detailRecord = initialData as AddonDetailRecord | undefined;

  return (
    <SMSModal
      testID="addon-form-modal"
      visible
      onClose={isLoading ? () => undefined : onClose}
      dismissOnBackdropPress={!isLoading}
      title={
        isEdit
          ? `Edit ${isServiceAddon ? 'Service Add-on' : 'Product Add-on'}`
          : `Create ${isServiceAddon ? 'Service Add-on' : 'Product Add-on'}`
      }
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={isLoading}
            onPress={onClose}
            style={styles.flex1}
          />
          <SMSButton
            testID="addon-form-submit-btn"
            title={isEdit ? 'Save Changes' : 'Create Add-on'}
            variant="primary"
            loading={isLoading}
            onPress={() => void handleSubmit()}
            style={styles.flex1}
          />
        </View>
      }
    >
      <View style={styles.form}>
        <View
          style={[
            styles.typeBanner,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <View style={styles.typeLeft}>
            {isServiceAddon ? (
              <Sparkles size={16} color={theme.colors.primary} />
            ) : (
              <Package size={16} color={theme.colors.primary} />
            )}
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {isServiceAddon ? 'Service Add-on' : 'Product Add-on'}
            </Text>
          </View>
          <SMSBadge
            label={
              isEdit
                ? 'Type Immutable'
                : isServiceAddon
                  ? 'Adds Time + Line Item'
                  : 'Checkout / Retail Upsell'
            }
            variant="primary"
            size="sm"
          />
        </View>

        {isEdit && detailRecord?.discontinuedProductWarning ? (
          <View
            style={[
              styles.warningBanner,
              {
                backgroundColor: theme.colors.warningSoft,
                borderColor: theme.colors.warning,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <AlertTriangle size={16} color={theme.colors.warning} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 17,
              }}
            >
              {detailRecord.discontinuedProductWarning}
            </Text>
          </View>
        ) : null}

        <SMSInput
          testID="addon-name-input"
          label="Add-on Name"
          required
          maxLength={150}
          placeholder={
            isServiceAddon ? 'e.g. Scalp Massage' : 'e.g. Premium Conditioner'
          }
          value={name}
          onChangeText={handleNameChange}
          error={errors.name || undefined}
        />

        <View style={styles.slugWrap}>
          <SMSInput
            testID="addon-slug-input"
            label="URL Slug"
            required
            maxLength={160}
            autoCapitalize="none"
            placeholder="e.g. scalp-massage"
            value={slug}
            onChangeText={handleSlugChange}
            error={errors.slug || undefined}
          />
          {slug ? (
            <View style={styles.slugStatusRow}>
              {slugState.checking ? (
                <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                  Checking slug...
                </Text>
              ) : slugState.available === true ? (
                <>
                  <CheckCircle2 size={13} color={theme.colors.success} />
                  <Text style={{ color: theme.colors.success, fontSize: 11 }}>
                    {slugState.message}
                  </Text>
                </>
              ) : slugState.available === false ? (
                <>
                  <XCircle size={13} color={theme.colors.danger} />
                  <Text style={{ color: theme.colors.danger, fontSize: 11 }}>
                    {slugState.message}
                  </Text>
                </>
              ) : null}
            </View>
          ) : null}
        </View>

        <SMSInput
          testID="addon-price-input"
          label="Price (₹)"
          required
          keyboardType="decimal-pad"
          placeholder="0.00"
          value={priceAmount}
          onChangeText={(raw) => {
            setPriceAmount(sanitizeDecimalInput(raw));
            setErrors((prev) => ({ ...prev, priceAmount: '' }));
          }}
          error={errors.priceAmount || undefined}
          helperText="0.00 allowed for complimentary add-ons"
        />

        {isServiceAddon ? (
          <SMSInput
            testID="addon-duration-input"
            label="Duration (Minutes)"
            required
            keyboardType="number-pad"
            placeholder="15"
            leftIcon={<Clock size={16} color={theme.colors.textMuted} />}
            value={durationMinutes}
            onChangeText={(raw) => {
              setDurationMinutes(sanitizeIntegerInput(raw));
              setErrors((prev) => ({ ...prev, durationMinutes: '' }));
            }}
            error={errors.durationMinutes || undefined}
            helperText="Extends appointment slot duration"
          />
        ) : (
          <View
            style={[
              styles.productBox,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View style={styles.typeBannerInner}>
              <Text
                style={{
                  flex: 1,
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Linked Module 23 Catalog Product (Optional)
              </Text>
              <SMSBadge
                label={
                  catalogAvailable
                    ? 'Catalog Connected'
                    : 'Module 23 Catalog Pending'
                }
                variant={catalogAvailable ? 'success' : 'warning'}
                size="sm"
              />
            </View>

            {!catalogAvailable ? (
              <View style={styles.infoNote}>
                <Info size={14} color={theme.colors.warning} />
                <Text
                  style={{
                    flex: 1,
                    color: theme.colors.textMuted,
                    fontSize: 11,
                    lineHeight: 16,
                  }}
                >
                  Module 23 Product Catalog is not yet connected in this
                  environment. You can still create and sell this Product Add-on
                  without a linked catalog product.
                </Text>
              </View>
            ) : (
              <SMSSearchInput
                testID="addon-product-search-input"
                value={productSearch}
                onChangeText={setProductSearch}
                placeholder="Search catalog products by name or SKU..."
              />
            )}

            <SMSDropdown
              testID="addon-linked-product-select"
              options={productOptions}
              value={linkedProductId}
              disabled={!catalogAvailable && !linkedProductId}
              placeholder={
                loadingProducts
                  ? 'Searching catalog...'
                  : 'Select catalog product (optional)...'
              }
              helperText="Discontinued products cannot be newly selected. Stock deduction follows Module 26 inventory rules when linked."
              onChange={(val) => setLinkedProductId(val || '')}
            />
          </View>
        )}

        <SMSDropdown<AddonStatus>
          testID="addon-status-select"
          label="Status"
          options={STATUS_OPTIONS}
          value={status}
          onChange={setStatus}
        />

        <SMSTextarea
          testID="addon-description-input"
          label="Description (Optional)"
          placeholder="Short description shown to staff and customers..."
          maxLength={255}
          showCharCount
          value={description}
          onChangeText={setDescription}
        />

        <View style={styles.imageSection}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.semibold,
            }}
          >
            Add-on Image (Optional)
          </Text>
          {imageUrl && resolvedImageSource ? (
            <View
              style={[
                styles.previewBox,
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
                onPress={() => setImageUrl(getRandomPicsumUrl(null, 800, 500))}
                style={styles.flex1}
              />
            ) : null}
            {imageUrl ? (
              <SMSButton
                title="Clear"
                variant="ghost"
                size="sm"
                leftIcon={<Trash2 size={14} color={theme.colors.danger} />}
                onPress={() => setImageUrl('')}
              />
            ) : null}
          </View>
        </View>

        <View
          style={[
            styles.toggleCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <SMSSwitch
            testID="addon-online-booking-switch"
            label="Available for Online Booking"
            description="When enabled, customers can select this add-on during self-service online booking. When disabled, it is offered only by staff at desk/POS checkout."
            value={onlineBookingEnabled}
            onValueChange={setOnlineBookingEnabled}
          />
        </View>
      </View>
    </SMSModal>
  );
}

export function AddonFormModal({
  visible,
  onClose,
  addonType = 'service_addon',
  initialData = null,
  isLoading = false,
  onSubmit,
}: AddonFormModalProps) {
  if (!visible) return null;
  const effectiveType = initialData?.addonType || addonType;

  return (
    <AddonFormBody
      key={`${effectiveType}:${initialData?.id || 'new'}`}
      onClose={onClose}
      effectiveType={effectiveType}
      initialData={initialData}
      isLoading={isLoading}
      onSubmit={onSubmit}
    />
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  typeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  typeLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  slugWrap: { gap: 4 },
  slugStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  productBox: { padding: 12, borderWidth: 1, gap: 10 },
  typeBannerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  infoNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  imageSection: { gap: 8 },
  previewBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderWidth: 1,
    overflow: 'hidden',
  },
  rowBtns: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  toggleCard: { padding: 12, borderWidth: 1 },
  footerRow: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
});
