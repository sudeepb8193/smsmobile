import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import {
  SMSButton,
  SMSInput,
  SMSModal,
  SMSSwitch,
  SMSTextarea,
} from '@/components/ui';
import type {
  ResourceCategory,
  ResourceTypeFormPayload,
  ResourceTypeRecord,
} from '../../types';
import {
  RESOURCE_CATEGORY_OPTIONS,
  RESOURCE_ICON_CATALOG,
} from '../../utils/resourceHelpers';

export interface ResourceTypeModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: ResourceTypeFormPayload) => Promise<unknown>;
  initialData?: ResourceTypeRecord | null;
  loading?: boolean;
}

function ResourceTypeFormBody({
  initialData,
  loading,
  onSubmit,
  onClose,
}: {
  initialData?: ResourceTypeRecord | null;
  loading: boolean;
  onSubmit: (payload: ResourceTypeFormPayload) => Promise<unknown>;
  onClose: () => void;
}) {
  const theme = useSmsTheme();
  const isEditing = Boolean(initialData?.id);

  const [name, setName] = useState(initialData?.name || '');
  const [category, setCategory] = useState<ResourceCategory>(
    initialData?.category || 'chair',
  );
  const [description, setDescription] = useState(
    initialData?.description || '',
  );
  const [iconKey, setIconKey] = useState(initialData?.iconKey || 'armchair');
  const [isActive, setIsActive] = useState(
    initialData ? initialData.status !== 'inactive' : true,
  );
  const [iconSearch, setIconSearch] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');

  const filteredIcons = useMemo(() => {
    const q = iconSearch.trim().toLowerCase();
    if (!q) return RESOURCE_ICON_CATALOG;
    return RESOURCE_ICON_CATALOG.filter(
      (item) =>
        item.key.includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.includes(q)),
    );
  }, [iconSearch]);

  const handleSubmit = async () => {
    setServerError('');
    const nextErrors: Record<string, string> = {};
    const trimmedName = name.trim();
    if (!trimmedName) {
      nextErrors.name = 'Resource type name is required';
    } else if (trimmedName.length > 100) {
      nextErrors.name = 'Name must not exceed 100 characters';
    }
    if (!category) {
      nextErrors.category = 'Category is required';
    }
    if (description.length > 255) {
      nextErrors.description = 'Description must not exceed 255 characters';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      await onSubmit({
        name: trimmedName,
        category,
        description: description.trim() || undefined,
        iconKey: iconKey || 'boxes',
        status: isActive ? 'active' : 'inactive',
      });
      onClose();
    } catch (err) {
      setServerError(
        normalizeApiError(err).message || 'Failed to save resource type',
      );
    }
  };

  return (
    <SMSModal
      testID="resource-type-modal"
      visible
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={isEditing ? 'Edit Resource Type' : 'Add Resource Type'}
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={loading}
            onPress={onClose}
            style={styles.flex1}
          />
          <SMSButton
            testID="resource-type-submit-btn"
            title={isEditing ? 'Save Changes' : 'Create Resource Type'}
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.flex1}
          />
        </View>
      }
    >
      <View style={styles.form}>
        {serverError ? (
          <View
            style={[
              styles.errBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
              {serverError}
            </Text>
          </View>
        ) : null}

        <SMSInput
          testID="resource-type-name-input"
          label="Resource Type Name"
          required
          maxLength={100}
          placeholder="e.g. Laser Equipment"
          value={name}
          onChangeText={(val) => {
            setName(val);
            setErrors((prev) => ({ ...prev, name: '' }));
          }}
          error={errors.name || undefined}
        />

        <SMSDropdown<ResourceCategory>
          testID="resource-type-category-select"
          label="Category"
          required
          options={RESOURCE_CATEGORY_OPTIONS}
          value={category}
          onChange={(val) => {
            setCategory(val);
            setErrors((prev) => ({ ...prev, category: '' }));
          }}
          error={errors.category || undefined}
        />

        <SMSTextarea
          testID="resource-type-desc-input"
          label="Description"
          maxLength={255}
          showCharCount
          placeholder="Optional description of this resource type..."
          value={description}
          onChangeText={setDescription}
          error={errors.description || undefined}
        />

        <View style={styles.iconSection}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.semibold,
            }}
          >
            Resource Icon
          </Text>
          <SMSSearchInput
            testID="resource-icon-search"
            value={iconSearch}
            onChangeText={setIconSearch}
            placeholder="Filter icons (chair, room, bed, laser)..."
          />
          <View style={styles.iconGrid}>
            {filteredIcons.map((item) => {
              const IconComp = item.icon;
              const selected = item.key === iconKey;
              return (
                <Pressable
                  key={item.key}
                  testID={`resource-icon-opt-${item.key}`}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  onPress={() => setIconKey(item.key)}
                  style={[
                    styles.iconTile,
                    {
                      backgroundColor: selected
                        ? theme.colors.primarySoft
                        : theme.colors.surface,
                      borderColor: selected
                        ? theme.colors.primary
                        : theme.colors.borderSubtle,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  <IconComp
                    size={18}
                    color={
                      selected ? theme.colors.primary : theme.colors.textMuted
                    }
                  />
                  <Text
                    numberOfLines={1}
                    style={{
                      color: selected
                        ? theme.colors.primary
                        : theme.colors.textSecondary,
                      fontSize: 10,
                      fontWeight: selected ? '700' : '500',
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View
          style={[
            styles.toggleBox,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <SMSSwitch
            testID="resource-type-active-switch"
            label="Active Status"
            description="Inactive types cannot be selected for new service mappings or resources."
            value={isActive}
            onValueChange={setIsActive}
          />
        </View>
      </View>
    </SMSModal>
  );
}

export function ResourceTypeModal({
  visible,
  onClose,
  onSubmit,
  initialData = null,
  loading = false,
}: ResourceTypeModalProps) {
  if (!visible) return null;

  return (
    <ResourceTypeFormBody
      key={initialData?.id || 'new'}
      initialData={initialData}
      loading={loading}
      onSubmit={onSubmit}
      onClose={onClose}
    />
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  errBox: { padding: 10, borderWidth: 1 },
  iconSection: { gap: 8 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconTile: {
    flexBasis: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
  },
  toggleBox: { padding: 12, borderWidth: 1 },
  footerRow: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
});
