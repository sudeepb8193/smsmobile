import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  DollarSign,
  Layers,
  RefreshCw,
  Save,
  Scissors,
  Sparkles,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, useToast } from '@/hooks';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDropdown } from '@/components/forms';
import {
  SMSButton,
  SMSCard,
  SMSInput,
  SMSSwitch,
  SMSTextarea,
} from '@/components/ui';
import { useAllCategoriesQuery } from '@/features/service-category';
import { servicesApi } from '../api/services.api';
import { useServiceMutations } from '../hooks/useServices';
import { ServicePortalPreview } from '../components/ServicePortalPreview';
import type { ServiceRecord, ServiceStatus } from '../types';
import {
  generateServiceSlug,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  sanitizeSlugInput,
  validateDuration,
  validatePercentage,
  validatePrice,
} from '../utils/serviceValidation';

export interface ServiceFormContentProps {
  mode: 'create' | 'edit';
  initialService?: ServiceRecord | null;
}

const CREATE_STATUS_OPTIONS: readonly { value: ServiceStatus; label: string }[] = [
  {
    value: 'active',
    label: 'Active (Available for appointments and catalog)',
  },
  {
    value: 'inactive',
    label: 'Inactive (Temporarily hidden from new bookings)',
  },
];

const EDIT_STATUS_CARDS: readonly {
  id: ServiceStatus;
  label: string;
  desc: string;
}[] = [
  {
    id: 'active',
    label: 'Active',
    desc: 'Available for booking & assignment',
  },
  {
    id: 'inactive',
    label: 'Inactive',
    desc: 'Temporarily hidden from booking',
  },
  {
    id: 'discontinued',
    label: 'Discontinued',
    desc: 'Retired from service menu',
  },
];

export function ServiceFormContent({
  mode,
  initialService = null,
}: ServiceFormContentProps) {
  const router = useRouter();
  const theme = useSmsTheme();
  const { effectiveOrgId } = useBranch();
  const { showToast } = useToast();

  const isEdit = mode === 'edit' && Boolean(initialService?.id);
  const mutations = useServiceMutations(effectiveOrgId);

  const [name, setName] = useState(() => initialService?.name ?? '');
  const [slug, setSlug] = useState(() => initialService?.slug ?? '');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(() => isEdit);
  const [categoryId, setCategoryId] = useState(
    () => initialService?.categoryId ?? '',
  );
  const [description, setDescription] = useState(
    () => initialService?.description ?? '',
  );
  const [basePriceAmount, setBasePriceAmount] = useState(() =>
    initialService?.basePriceAmount !== undefined &&
    initialService?.basePriceAmount !== null
      ? String(initialService.basePriceAmount)
      : '',
  );
  const [baseDurationMinutes, setBaseDurationMinutes] = useState(() =>
    initialService?.baseDurationMinutes !== undefined &&
    initialService?.baseDurationMinutes !== null
      ? String(initialService.baseDurationMinutes)
      : '',
  );
  const [defaultDiscountPercentage, setDefaultDiscountPercentage] = useState(
    () =>
      initialService?.defaultDiscountPercentage !== undefined &&
      initialService?.defaultDiscountPercentage !== null
        ? String(initialService.defaultDiscountPercentage)
        : '',
  );
  const [taxRateOverridePercentage, setTaxRateOverridePercentage] = useState(
    () =>
      initialService?.taxRateOverridePercentage !== undefined &&
      initialService?.taxRateOverridePercentage !== null
        ? String(initialService.taxRateOverridePercentage)
        : '',
  );
  const [isTaxInclusive, setIsTaxInclusive] = useState(() =>
    Boolean(initialService?.isTaxInclusive),
  );
  const [onlineBookingEnabled, setOnlineBookingEnabled] = useState(() =>
    initialService?.onlineBookingEnabled !== undefined
      ? Boolean(initialService.onlineBookingEnabled)
      : true,
  );
  const [status, setStatus] = useState<ServiceStatus>(
    () => initialService?.status ?? 'active',
  );

  const [slugStatus, setSlugStatus] = useState<{
    checking: boolean;
    available: boolean | null;
    message: string;
  }>({ checking: false, available: null, message: '' });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const categoriesQuery = useAllCategoriesQuery({
    organizationId: effectiveOrgId,
    includeInactive: false,
    enabled: Boolean(effectiveOrgId),
  });

  const categoryOptions = useMemo(() => {
    const cats = categoriesQuery.data ?? [];
    const options: { value: string; label: string; thumb?: string }[] = [];
    for (const c of cats) {
      const parentThumb = c.media?.find(
        (m) => m.mediaType === 'thumbnail',
      )?.mediaUrl;
      options.push({ value: c.id, label: c.name, thumb: parentThumb });
      for (const child of c.children ?? []) {
        const childThumb =
          child.media?.find((m) => m.mediaType === 'thumbnail')?.mediaUrl ??
          parentThumb;
        options.push({
          value: child.id,
          label: `${c.name} > ${child.name}`,
          thumb: childThumb,
        });
      }
    }
    return options;
  }, [categoriesQuery.data]);

  const selectedCategory = useMemo(
    () => categoryOptions.find((c) => c.value === categoryId) ?? null,
    [categoryOptions, categoryId],
  );

  const handleNameChange = (nextName: string) => {
    setName(nextName);
    if (!isEdit && !slugManuallyEdited) {
      setSlug(generateServiceSlug(nextName));
    }
    setErrors((prev) => ({ ...prev, name: '' }));
  };

  const handleSlugChange = (nextSlug: string) => {
    setSlugManuallyEdited(true);
    setSlug(sanitizeSlugInput(nextSlug));
    setErrors((prev) => ({ ...prev, slug: '' }));
  };

  const handleRegenerateSlug = () => {
    setSlug(generateServiceSlug(name));
    setErrors((prev) => ({ ...prev, slug: '' }));
  };

  useEffect(() => {
    const trimmed = slug.trim();
    if (!trimmed || !effectiveOrgId) {
      return;
    }
    if (isEdit && trimmed === initialService?.slug) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      setSlugStatus({
        checking: true,
        available: null,
        message: 'Checking availability...',
      });
      void servicesApi
        .checkSlugAvailability(trimmed, initialService?.id, effectiveOrgId)
        .then((res) => {
          if (cancelled) return;
          setSlugStatus({
            checking: false,
            available: res.available,
            message: res.available
              ? 'Slug is available'
              : 'Slug is already in use',
          });
        })
        .catch(() => {
          if (cancelled) return;
          setSlugStatus({
            checking: false,
            available: isEdit ? null : true,
            message: '',
          });
        });
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [slug, effectiveOrgId, isEdit, initialService?.id, initialService?.slug]);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Service name is required';
    if (!categoryId) nextErrors.categoryId = 'Service category is mandatory';
    if (!slug.trim()) nextErrors.slug = 'Slug is required';
    if (slugStatus.available === false) {
      nextErrors.slug = 'Slug is already taken';
    }

    const priceErr = validatePrice(basePriceAmount, 'Base price');
    if (priceErr) nextErrors.basePriceAmount = priceErr;

    const durErr = validateDuration(baseDurationMinutes, {
      required: true,
      label: 'Duration',
    });
    if (durErr) nextErrors.baseDurationMinutes = durErr;

    const taxErr = validatePercentage(taxRateOverridePercentage, {
      required: false,
      label: 'Tax rate override',
    });
    if (taxErr) nextErrors.taxRateOverridePercentage = taxErr;

    const discErr = validatePercentage(defaultDiscountPercentage, {
      required: false,
      label: 'Discount percentage',
    });
    if (discErr) nextErrors.defaultDiscountPercentage = discErr;

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const isPending =
    mutations.createService.isPending || mutations.updateService.isPending;

  const handleSubmit = async () => {
    if (!validate()) {
      showToast({
        message: 'Please correct the validation errors before submitting.',
        variant: 'error',
      });
      return;
    }

    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      categoryId,
      description: description.trim() || null,
      basePriceAmount: Number(basePriceAmount),
      baseDurationMinutes: Math.round(Number(baseDurationMinutes)),
      isTaxInclusive,
      taxRateOverridePercentage:
        taxRateOverridePercentage !== ''
          ? Number(taxRateOverridePercentage)
          : null,
      defaultDiscountPercentage:
        defaultDiscountPercentage !== ''
          ? Number(defaultDiscountPercentage)
          : 0,
      onlineBookingEnabled,
      status,
    };

    try {
      if (isEdit && initialService) {
        await mutations.updateService.mutateAsync({
          id: initialService.id,
          dto: payload,
        });
        router.replace(`/(staff)/services/${initialService.id}` as never);
      } else {
        const created = await mutations.createService.mutateAsync(payload);
        router.replace(`/(staff)/services/${created.id}` as never);
      }
    } catch {
      // Error toast handled in mutation
    }
  };

  const slugHelper = (() => {
    if (!slug.trim()) {
      return 'Used for customer online booking and shareable links';
    }
    if (isEdit && slug.trim() === initialService?.slug) {
      return 'Current service URL slug';
    }
    if (slugStatus.checking) return 'Checking slug availability...';
    if (slugStatus.available === true) return `✓ ${slugStatus.message}`;
    if (slugStatus.available === false) return undefined;
    return 'Used for customer online booking and shareable links';
  })();

  return (
    <SMSScreen
      scrollable
      keyboardAware
      header={
        <AppHeader
          testID={isEdit ? 'service-edit-header' : 'service-create-header'}
          title={isEdit ? 'Edit Service' : 'Create New Service'}
          subtitle={
            isEdit
              ? `/${initialService?.slug ?? ''}`
              : 'Define identity, pricing & booking rules'
          }
          onBackPress={() => router.back()}
          rightAction={
            <SMSButton
              testID="service-form-header-submit-btn"
              title={isEdit ? 'Save' : 'Create'}
              variant="secondary"
              size="sm"
              loading={isPending}
              leftIcon={
                isEdit ? (
                  <Save size={14} color={theme.colors.primary} />
                ) : (
                  <Sparkles size={14} color={theme.colors.primary} />
                )
              }
              onPress={() => void handleSubmit()}
            />
          }
        />
      }
    >
      {/* SECTION 1: BASIC INFORMATION */}
      <SMSCard variant="elevated" style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Scissors size={16} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
              flex: 1,
            }}
          >
            1. Basic Information
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            * Mandatory
          </Text>
        </View>

        <SMSInput
          testID="service-name-input"
          label="Service Name"
          required
          placeholder="e.g. Balayage Highlights & Blowdry"
          maxLength={150}
          value={name}
          onChangeText={handleNameChange}
          error={errors.name || undefined}
        />

        <SMSDropdown
          testID="service-category-select"
          label="Service Category"
          required
          searchable
          placeholder="Select Category"
          options={categoryOptions}
          value={categoryId}
          onChange={(val) => {
            setCategoryId(val);
            setErrors((prev) => ({ ...prev, categoryId: '' }));
          }}
          error={errors.categoryId || undefined}
        />

        <View style={styles.slugWrap}>
          {isEdit ? (
            <View style={styles.slugTopRow}>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                }}
              >
                URL-Safe Slug
              </Text>
              <Pressable
                testID="service-reset-slug-btn"
                onPress={handleRegenerateSlug}
                style={styles.regenBtn}
              >
                <RefreshCw size={12} color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.primary,
                    fontSize: 11,
                    fontWeight: '600',
                  }}
                >
                  Reset to Name
                </Text>
              </Pressable>
            </View>
          ) : null}

          <SMSInput
            testID="service-slug-input"
            label="URL-Safe Slug"
            required
            placeholder="e.g. balayage-highlights-blowdry"
            maxLength={160}
            autoCapitalize="none"
            value={slug}
            onChangeText={handleSlugChange}
            error={
              errors.slug ||
              (slugStatus.available === false ? slugStatus.message : undefined)
            }
            helperText={slugHelper}
            rightIcon={
              slugStatus.checking ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : undefined
            }
          />
        </View>

        <SMSTextarea
          testID="service-description-input"
          label="Service Description"
          placeholder="Describe the treatment, benefits, products used, and what clients should anticipate..."
          maxLength={500}
          showCharCount
          value={description}
          onChangeText={setDescription}
        />
      </SMSCard>

      {/* SECTION 2: PRICING & DURATION */}
      <SMSCard variant="elevated" style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <DollarSign size={16} color={theme.colors.success} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
              flex: 1,
            }}
          >
            2. Pricing & Duration
          </Text>
        </View>

        <View style={styles.rowGrid}>
          <View style={styles.flex1}>
            <SMSInput
              testID="service-price-input"
              label="Base Price (₹)"
              required
              placeholder="500.00"
              keyboardType="decimal-pad"
              maxLength={11}
              value={basePriceAmount}
              onChangeText={(raw) => {
                const val = sanitizeDecimalInput(raw);
                setBasePriceAmount(val);
                setErrors((prev) => ({
                  ...prev,
                  basePriceAmount: val ? validatePrice(val, 'Base price') : '',
                }));
              }}
              error={errors.basePriceAmount || undefined}
            />
          </View>
          <View style={styles.flex1}>
            <SMSInput
              testID="service-duration-input"
              label="Duration (Mins)"
              required
              placeholder="45"
              keyboardType="number-pad"
              maxLength={4}
              value={baseDurationMinutes}
              onChangeText={(raw) => {
                const val = sanitizeIntegerInput(raw);
                setBaseDurationMinutes(val);
                setErrors((prev) => ({
                  ...prev,
                  baseDurationMinutes: val
                    ? validateDuration(val, {
                        required: true,
                        label: 'Duration',
                      })
                    : '',
                }));
              }}
              error={errors.baseDurationMinutes || undefined}
            />
          </View>
        </View>

        <View style={styles.rowGrid}>
          <View style={styles.flex1}>
            <SMSInput
              testID="service-discount-input"
              label="Default Discount (%)"
              placeholder="0"
              keyboardType="decimal-pad"
              maxLength={6}
              value={defaultDiscountPercentage}
              onChangeText={(raw) => {
                const val = sanitizeDecimalInput(raw);
                setDefaultDiscountPercentage(val);
                setErrors((prev) => ({
                  ...prev,
                  defaultDiscountPercentage: validatePercentage(val, {
                    required: false,
                    label: 'Discount percentage',
                  }),
                }));
              }}
              error={errors.defaultDiscountPercentage || undefined}
              helperText="0-100%"
            />
          </View>
          <View style={styles.flex1}>
            <SMSInput
              testID="service-tax-input"
              label="Tax Override (%)"
              placeholder="Org default"
              keyboardType="decimal-pad"
              maxLength={6}
              value={taxRateOverridePercentage}
              onChangeText={(raw) => {
                const val = sanitizeDecimalInput(raw);
                setTaxRateOverridePercentage(val);
                setErrors((prev) => ({
                  ...prev,
                  taxRateOverridePercentage: validatePercentage(val, {
                    required: false,
                    label: 'Tax rate override',
                  }),
                }));
              }}
              error={errors.taxRateOverridePercentage || undefined}
              helperText="Blank = org tax"
            />
          </View>
        </View>

        <View
          style={[
            styles.toggleCard,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <SMSSwitch
            testID="service-tax-inclusive-switch"
            label="Tax-Inclusive Pricing"
            description="When enabled, base price shown to clients already includes applicable taxes"
            value={isTaxInclusive}
            onValueChange={setIsTaxInclusive}
          />
        </View>
      </SMSCard>

      {/* SECTION 3: AVAILABILITY & STATUS */}
      <SMSCard variant="elevated" style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <CheckCircle2 size={16} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
              flex: 1,
            }}
          >
            3. Availability & Catalog Status
          </Text>
        </View>

        <View
          style={[
            styles.toggleCard,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <SMSSwitch
            testID="service-online-booking-switch"
            label="Enable Online Booking"
            description="Allow clients to select and self-schedule this service on the customer portal"
            value={onlineBookingEnabled}
            onValueChange={setOnlineBookingEnabled}
          />
        </View>

        {isEdit ? (
          <View style={styles.statusCards}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Catalog Status
            </Text>
            {EDIT_STATUS_CARDS.map((card) => {
              const selected = status === card.id;
              return (
                <Pressable
                  key={card.id}
                  testID={`service-edit-status-${card.id}`}
                  onPress={() => setStatus(card.id)}
                  style={[
                    styles.statusOptionCard,
                    {
                      borderRadius: theme.radius.lg,
                      backgroundColor: selected
                        ? theme.colors.primarySoft
                        : theme.colors.background,
                      borderColor: selected
                        ? theme.colors.primary
                        : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: selected
                        ? theme.colors.primary
                        : theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.sm,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {card.label}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: theme.typography.fontSizes.xs,
                      marginTop: 2,
                    }}
                  >
                    {card.desc}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <SMSDropdown<ServiceStatus>
            testID="service-create-status-select"
            label="Initial Status"
            options={CREATE_STATUS_OPTIONS}
            value={status}
            onChange={setStatus}
          />
        )}
      </SMSCard>

      {/* LIVE CUSTOMER PORTAL PREVIEW */}
      <ServicePortalPreview
        name={name || 'Service Title'}
        categoryName={selectedCategory?.label ?? initialService?.category?.name ?? 'Category'}
        description={
          description ||
          'Service description will appear here as you type...'
        }
        basePrice={basePriceAmount || 0}
        durationMinutes={baseDurationMinutes || 30}
        defaultDiscount={defaultDiscountPercentage || 0}
        onlineBookingEnabled={onlineBookingEnabled}
        status={status}
        thumbnailUrl={initialService?.effectiveThumbnail ?? ''}
        categoryThumbnailUrl={selectedCategory?.thumb ?? ''}
      />

      <View
        style={[
          styles.noticeBox,
          {
            backgroundColor: theme.colors.primarySoft,
            borderColor: theme.colors.primaryBorder,
            borderRadius: theme.radius.xl,
          },
        ]}
      >
        <View style={styles.sectionHeader}>
          <Layers size={15} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            Multi-Branch & Advanced Configuration
          </Text>
        </View>
        <Text
          style={{
            color: theme.colors.textSecondary,
            fontSize: theme.typography.fontSizes.xs,
            lineHeight: 17,
          }}
        >
          Branch-specific price overrides, media gallery uploads, branch availability restrictions, staff commission rules, product BOM, and resource reservations are configured in the service details tabs.
        </Text>
      </View>

      <View style={styles.footerActions}>
        <SMSButton
          testID="service-form-cancel-btn"
          title="Cancel"
          variant="outline"
          disabled={isPending}
          onPress={() => router.back()}
          style={styles.flex1}
        />
        <SMSButton
          testID="service-form-submit-btn"
          title={isEdit ? 'Save Changes' : 'Create Service'}
          variant="primary"
          loading={isPending}
          onPress={() => void handleSubmit()}
          style={styles.flex1}
        />
      </View>
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  sectionCard: { gap: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  slugWrap: { gap: 4 },
  slugTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  regenBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowGrid: { flexDirection: 'row', gap: 10 },
  flex1: { flex: 1 },
  toggleCard: { padding: 12, borderWidth: 1 },
  statusCards: { gap: 8 },
  statusOptionCard: { padding: 12, borderWidth: 1 },
  noticeBox: { padding: 14, borderWidth: 1, gap: 6 },
  footerActions: { flexDirection: 'row', gap: 12, paddingTop: 4 },
});
