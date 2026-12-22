import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AlertCircle, CheckCircle2 } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown } from '@/components/forms';
import {
  SMSButton,
  SMSInput,
  SMSModal,
  SMSSwitch,
  SMSTextarea,
} from '@/components/ui';
import { serviceCategoryApi } from '../api/serviceCategory.api';
import { renderCategoryIcon } from '../constants/iconCatalog';
import {
  SLUG_PATTERN,
  generateCategorySlug,
} from '../schemas/serviceCategory.schema';
import type {
  CategoryStatus,
  CreateCategoryPayload,
  ServiceCategoryRecord,
  UpdateCategoryPayload,
} from '../types';
import { IconPickerSection } from './IconPickerSection';

export interface CategoryFormModalProps {
  visible: boolean;
  onClose: () => void;
  category?: ServiceCategoryRecord | null;
  parentCategory?: ServiceCategoryRecord | null;
  topLevelCategories: ServiceCategoryRecord[];
  organizationId?: string | null;
  isSubmitting: boolean;
  onCreate: (payload: CreateCategoryPayload) => Promise<unknown>;
  onUpdate: (params: {
    id: string;
    data: UpdateCategoryPayload;
  }) => Promise<unknown>;
}

export function CategoryFormModal({
  visible,
  onClose,
  category = null,
  parentCategory = null,
  topLevelCategories,
  organizationId,
  isSubmitting,
  onCreate,
  onUpdate,
}: CategoryFormModalProps) {
  const theme = useSmsTheme();
  const isEdit = Boolean(category?.id);
  const hasSubcategories = Boolean(
    isEdit && category?.children && category.children.length > 0,
  );

  const [name, setName] = useState(() => category?.name || '');
  const [slug, setSlug] = useState(() => category?.slug || '');
  const [isSlugManual, setIsSlugManual] = useState(() => Boolean(category));
  const [description, setDescription] = useState(() => category?.description || '');
  const [iconKey, setIconKey] = useState(() => category?.iconKey || 'scissors');
  const [parentCategoryId, setParentCategoryId] = useState(
    () => category?.parentCategoryId || parentCategory?.id || '',
  );
  const [status, setStatus] = useState<CategoryStatus>(
    () => category?.status || 'active',
  );

  const [isCheckingSlug, setIsCheckingSlug] = useState(false);
  const [slugAvailable, setSlugAvailable] = useState(true);
  const [suggestedSlug, setSuggestedSlug] = useState('');
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleNameChange = (nextName: string) => {
    setName(nextName);
    if (!isSlugManual && !isEdit) {
      const nextSlug = nextName.trim() ? generateCategorySlug(nextName) : '';
      setSlug(nextSlug);
      if (!nextSlug) {
        setSlugAvailable(true);
        setSuggestedSlug('');
        setIsCheckingSlug(false);
      }
    }
  };

  const handleSlugChange = (nextSlug: string) => {
    setIsSlugManual(true);
    setSlug(nextSlug);
    if (!nextSlug.trim()) {
      setSlugAvailable(true);
      setSuggestedSlug('');
      setIsCheckingSlug(false);
    }
  };

  // Debounced live slug check matching web CategoryFormModal
  useEffect(() => {
    if (!visible) return;
    const trimmedSlug = slug.trim();
    if (!trimmedSlug) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      setIsCheckingSlug(true);
      void serviceCategoryApi
        .checkSlugAvailability({
          slug: trimmedSlug,
          excludeId: category?.id,
          organizationId,
        })
        .then((res) => {
          if (cancelled) return;
          setSlugAvailable(res.isAvailable);
          setSuggestedSlug(res.suggestedSlug || '');
        })
        .catch(() => {
          if (!cancelled) setSlugAvailable(true);
        })
        .finally(() => {
          if (!cancelled) setIsCheckingSlug(false);
        });
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [slug, category?.id, organizationId, visible]);

  const parentOptions = useMemo(
    () => [
      { value: '', label: 'None (Top-Level Category)' },
      ...topLevelCategories
        .filter((cat) => !category || cat.id !== category.id)
        .map((cat) => ({
          value: cat.id,
          label: `${cat.name} (${cat.slug})`,
        })),
    ],
    [topLevelCategories, category],
  );

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();

    if (!trimmedName) {
      setValidationError('Category name is required.');
      return;
    }
    if (!trimmedSlug || !SLUG_PATTERN.test(trimmedSlug)) {
      setValidationError(
        'Slug must be URL-safe (lowercase letters, numbers, and single hyphens).',
      );
      return;
    }
    if (!slugAvailable) {
      setValidationError('Slug is already in use. Choose another or tap suggested slug.');
      return;
    }

    setValidationError(null);
    const trimmedDesc = description.trim();

    try {
      if (isEdit && category) {
        await onUpdate({
          id: category.id,
          data: {
            name: trimmedName,
            slug: trimmedSlug,
            description: trimmedDesc || null,
            iconKey: iconKey || 'scissors',
            parentCategoryId: parentCategoryId || null,
            status,
          },
        });
      } else {
        await onCreate({
          name: trimmedName,
          slug: trimmedSlug || undefined,
          description: trimmedDesc || undefined,
          iconKey: iconKey || 'scissors',
          parentCategoryId: parentCategoryId || null,
          status,
        });
      }
      onClose();
    } catch {
      // Mutation toast handles API errors
    }
  };

  const modalTitle = isEdit
    ? `Edit Category: ${category?.name ?? ''}`
    : parentCategory
      ? `New Subcategory under ${parentCategory.name}`
      : 'New Service Category';

  return (
    <SMSModal
      testID="category-form-modal"
      visible={visible}
      onClose={isSubmitting ? () => undefined : onClose}
      dismissOnBackdropPress={!isSubmitting}
      showCloseButton={!isSubmitting}
      title={modalTitle}
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            testID="category-form-cancel-btn"
            title="Cancel"
            variant="ghost"
            disabled={isSubmitting}
            onPress={onClose}
          />
          <SMSButton
            testID="category-form-submit-btn"
            title={isEdit ? 'Save Changes' : 'Create Category'}
            variant="primary"
            loading={isSubmitting}
            disabled={isSubmitting || !name.trim() || !slugAvailable}
            onPress={() => void handleSubmit()}
          />
        </View>
      }
    >
      <View style={styles.formStack}>
        {validationError ? (
          <View
            testID="category-form-error"
            style={[
              styles.errorBanner,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <AlertCircle size={15} color={theme.colors.danger} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.danger,
                fontSize: theme.typography.fontSizes.xs,
              }}
            >
              {validationError}
            </Text>
          </View>
        ) : null}

        {/* Name */}
        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              Category Name{' '}
              <Text style={{ color: theme.colors.danger }}>*</Text>
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 11,
              }}
            >
              {name.length}/80
            </Text>
          </View>
          <SMSInput
            testID="category-name-input"
            value={name}
            onChangeText={handleNameChange}
            placeholder="e.g. Hair Cutting, Skin Care, Manicure"
            maxLength={80}
          />
        </View>

        {/* URL-Safe Slug */}
        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              URL-Safe Slug{' '}
              <Text style={{ color: theme.colors.danger }}>*</Text>
            </Text>
            <View style={styles.slugStatusRow}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                {slug.length}/90
              </Text>
              {isCheckingSlug ? (
                <View style={styles.slugBadge}>
                  <ActivityIndicator size="small" color={theme.colors.textMuted} />
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Checking...
                  </Text>
                </View>
              ) : slugAvailable ? (
                <View style={styles.slugBadge}>
                  <CheckCircle2 size={12} color={theme.colors.success} />
                  <Text style={{ color: theme.colors.success, fontSize: 11 }}>
                    Available
                  </Text>
                </View>
              ) : (
                <View style={styles.slugBadge}>
                  <AlertCircle size={12} color={theme.colors.danger} />
                  <Text style={{ color: theme.colors.danger, fontSize: 11 }}>
                    Already in use
                  </Text>
                </View>
              )}
            </View>
          </View>
          <SMSInput
            testID="category-slug-input"
            value={slug}
            onChangeText={handleSlugChange}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="e.g. hair-cutting"
            maxLength={90}
          />
          {!slugAvailable && suggestedSlug ? (
            <Pressable
              testID="category-suggested-slug-btn"
              onPress={() => setSlug(suggestedSlug)}
              style={styles.suggestedSlugRow}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Suggested available slug:{' '}
                <Text
                  style={{
                    color: theme.colors.primary,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {suggestedSlug}
                </Text>
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* Hierarchy Level (2-Level Boundary) */}
        <View style={styles.fieldGroup}>
          <SMSDropdown
            testID="category-parent-dropdown"
            label="Hierarchy Level"
            options={parentOptions}
            value={parentCategoryId}
            onChange={(val) => setParentCategoryId(val)}
            placeholder="Select Parent Category..."
            disabled={hasSubcategories}
          />
          {hasSubcategories && category ? (
            <Text style={{ color: theme.colors.warning, fontSize: 11 }}>
              This category has {category.children.length} subcategory(ies) and
              cannot be converted into a subcategory.
            </Text>
          ) : null}
        </View>

        {/* Curated Icon Selection */}
        <View style={styles.fieldGroup}>
          <Text
            style={{
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.semibold,
            }}
          >
            Category Icon
          </Text>
          <Pressable
            testID="category-icon-selector-btn"
            onPress={() => setIsIconPickerOpen((prev) => !prev)}
            style={[
              styles.iconPreviewBtn,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View
              style={[
                styles.iconPreviewTile,
                {
                  backgroundColor: theme.colors.primarySoft,
                  borderColor: theme.colors.primaryBorder,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              {renderCategoryIcon(iconKey, 20, theme.colors.primary)}
            </View>
            <View style={styles.iconMeta}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.semibold,
                  textTransform: 'capitalize',
                }}
              >
                {iconKey || 'Select Icon'}
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Tap to change curated salon icon
              </Text>
            </View>
          </Pressable>

          {isIconPickerOpen ? (
            <IconPickerSection
              value={iconKey}
              onChange={(nextKey) => {
                setIconKey(nextKey);
                setIsIconPickerOpen(false);
              }}
              onClose={() => setIsIconPickerOpen(false)}
            />
          ) : null}
        </View>

        {/* Description */}
        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              Description (Optional)
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              {description.length}/255
            </Text>
          </View>
          <SMSTextarea
            testID="category-description-input"
            value={description}
            onChangeText={setDescription}
            placeholder="Brief description for customer browsing and staff guidelines..."
            maxLength={255}
            rows={2}
          />
        </View>

        {/* Active Status */}
        <View
          style={[
            styles.statusBox,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <View style={styles.statusText}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              Active Status
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Active categories are published to the booking portal and POS
            </Text>
          </View>
          <SMSSwitch
            testID="category-status-switch"
            value={status === 'active'}
            onValueChange={(checked) => setStatus(checked ? 'active' : 'inactive')}
          />
        </View>
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  formStack: {
    gap: 14,
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  slugStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  slugBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  suggestedSlugRow: {
    marginTop: 2,
  },
  iconPreviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  iconPreviewTile: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconMeta: {
    flex: 1,
    gap: 2,
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    padding: 12,
    gap: 12,
  },
  statusText: {
    flex: 1,
    gap: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    padding: 10,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
  },
});
