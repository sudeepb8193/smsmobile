import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CheckSquare,
  Globe2,
  Info,
  Layers,
  Plus,
  Square,
  Star,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSSearchInput } from '@/components/forms';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSSwitch,
} from '@/components/ui';
import { normalizeApiError } from '@/lib/api/errors';
import {
  useAddonMutations,
  useAddonServiceMappingsQuery,
  useSearchCompatibleServicesQuery,
} from '../../hooks/useAddons';
import type { AddonServiceMappingRecord } from '../../types';
import {
  formatCurrency,
  formatDurationMinutes,
} from '../../utils/addonValidation';

export interface CompatibleServicesTabProps {
  addonId: string;
  canEdit?: boolean;
}

export function CompatibleServicesTab({
  addonId,
  canEdit = false,
}: CompatibleServicesTabProps) {
  const theme = useSmsTheme();
  const { data, isLoading, isError, error, refetch } =
    useAddonServiceMappingsQuery(addonId);
  const mutations = useAddonMutations();

  const [serviceSearch, setServiceSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [markRecommendedOnAdd, setMarkRecommendedOnAdd] = useState(false);
  const [removingMapping, setRemovingMapping] =
    useState<AddonServiceMappingRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(serviceSearch.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [serviceSearch]);

  const { data: catalogServices = [], isLoading: searchingServices } =
    useSearchCompatibleServicesQuery(debouncedSearch, { enabled: canEdit });

  const mappings = useMemo(() => data?.items || [], [data?.items]);
  const isUniversal = Boolean(data?.isUniversal);

  const availableOptions = useMemo(() => {
    const mappedSet = new Set(mappings.map((m) => m.serviceId));
    return (Array.isArray(catalogServices) ? catalogServices : []).filter(
      (svc) => !mappedSet.has(svc.id),
    );
  }, [catalogServices, mappings]);

  if (isLoading) {
    return <SMSLoading label="Loading compatible services..." />;
  }

  if (isError) {
    return (
      <SMSErrorState
        message={
          normalizeApiError(error).message ||
          'Unable to load compatible services.'
        }
        retryLabel="Retry"
        onRetry={() => void refetch()}
      />
    );
  }

  const toggleCandidate = (serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId],
    );
  };

  const handleAddMappings = async () => {
    if (selectedServiceIds.length === 0) return;
    try {
      await mutations.addServiceMappings.mutateAsync({
        addonId,
        mappings: selectedServiceIds.map((serviceId) => ({
          serviceId,
          isRecommended: markRecommendedOnAdd,
        })),
      });
      setSelectedServiceIds([]);
      setMarkRecommendedOnAdd(false);
    } catch {
      // Handled by mutation toast
    }
  };

  const handleConfirmRemove = async () => {
    if (!removingMapping) return;
    try {
      await mutations.removeServiceMapping.mutateAsync({
        addonId,
        serviceId: removingMapping.serviceId,
      });
      setRemovingMapping(null);
    } catch {
      // Handled by mutation toast
    }
  };

  const isLastMapping = mappings.length === 1;

  return (
    <View testID="addon-compatible-services-tab" style={styles.stack}>
      {/* Universal vs Restricted Status Banner */}
      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.flex1}>
            <Text
              style={{
                color: theme.colors.primary,
                fontSize: 11,
                fontWeight: '700',
                textTransform: 'uppercase',
              }}
            >
              Service Compatibility Matrix
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
                marginTop: 2,
              }}
            >
              Compatible Base Services
            </Text>
          </View>
          <SMSBadge
            testID="addon-service-scope-badge"
            label={
              isUniversal
                ? 'Universal (All Services)'
                : `Restricted to ${mappings.length} Service(s)`
            }
            variant={isUniversal ? 'primary' : 'success'}
            size="sm"
          />
        </View>

        <View
          style={[
            styles.infoBox,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <Info size={15} color={theme.colors.primary} />
          <Text
            style={{
              flex: 1,
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
              lineHeight: 17,
            }}
          >
            {isUniversal
              ? 'This add-on currently has zero specific service mappings, so it is universally available across all compatible services. Add specific services below to restrict where it is suggested.'
              : 'Only the mapped services below will offer this add-on during booking and checkout. Recommended add-ons appear first and are highlighted as upsells.'}
          </Text>
        </View>
      </SMSCard>

      {/* Add Service Mapping Form */}
      {canEdit ? (
        <SMSCard variant="elevated" style={styles.card}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            Add Compatible Services
          </Text>

          <SMSSearchInput
            testID="addon-compatible-search-input"
            value={serviceSearch}
            onChangeText={setServiceSearch}
            placeholder="Search active services by name or slug..."
          />

          {searchingServices ? (
            <SMSLoading label="Searching services..." />
          ) : availableOptions.length === 0 ? (
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
              }}
            >
              {catalogServices.length === 0
                ? 'No eligible active services found.'
                : 'All matching active services are already mapped.'}
            </Text>
          ) : (
            <View style={styles.optionList}>
              {availableOptions.map((svc) => {
                const selected = selectedServiceIds.includes(svc.id);
                return (
                  <Pressable
                    key={svc.id}
                    testID={`addon-select-svc-${svc.id}`}
                    accessibilityRole="button"
                    onPress={() => toggleCandidate(svc.id)}
                    style={[
                      styles.optionRow,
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
                    {selected ? (
                      <CheckSquare size={18} color={theme.colors.primary} />
                    ) : (
                      <Square size={18} color={theme.colors.textMuted} />
                    )}
                    <View style={styles.flex1}>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.sm,
                          fontWeight: theme.typography.fontWeights.semibold,
                        }}
                      >
                        {svc.name}
                      </Text>
                      <Text
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: 11,
                        }}
                      >
                        {formatCurrency(svc.basePriceAmount)} ·{' '}
                        {svc.baseDurationMinutes}m
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

          <SMSSwitch
            testID="addon-mark-recommended-switch"
            label="Mark as Recommended Upsell"
            description="Recommended add-ons appear first in booking & checkout prompts"
            value={markRecommendedOnAdd}
            onValueChange={setMarkRecommendedOnAdd}
          />

          <SMSButton
            testID="addon-add-mappings-btn"
            title={`Add Mapping${selectedServiceIds.length > 1 ? 's' : ''}`}
            variant="primary"
            leftIcon={<Plus size={15} color={theme.colors.onPrimary} />}
            loading={mutations.addServiceMappings.isPending}
            disabled={selectedServiceIds.length === 0}
            onPress={() => void handleAddMappings()}
            fullWidth
          />
        </SMSCard>
      ) : null}

      {/* Mapped Services List */}
      <SMSCard variant="elevated" style={styles.card}>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.sm,
            fontWeight: theme.typography.fontWeights.bold,
          }}
        >
          Mapped Services ({mappings.length})
        </Text>

        {mappings.length === 0 ? (
          <SMSEmptyState
            icon={<Globe2 size={32} color={theme.colors.primary} />}
            title="Universally Available Across All Services"
            description="No service restrictions are configured. Every active service in your organization can offer this add-on."
          />
        ) : (
          <View style={styles.optionList}>
            {mappings.map((mapping) => (
              <View
                key={mapping.id}
                testID={`addon-mapping-row-${mapping.serviceId}`}
                style={[
                  styles.mappingCard,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.lg,
                  },
                ]}
              >
                <View style={styles.mappingTop}>
                  <Layers size={15} color={theme.colors.primary} />
                  <Text
                    numberOfLines={1}
                    style={{
                      flex: 1,
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.sm,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {mapping.service?.name}
                  </Text>
                  {mapping.service?.status === 'discontinued' ? (
                    <SMSBadge label="Discontinued" variant="danger" size="sm" />
                  ) : null}
                </View>

                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                  }}
                >
                  {mapping.service?.categoryName || 'Uncategorized'} ·{' '}
                  {formatCurrency(mapping.service?.basePriceAmount)} ·{' '}
                  {formatDurationMinutes(mapping.service?.baseDurationMinutes)}
                </Text>

                <View style={styles.mappingActions}>
                  <Pressable
                    testID={`addon-toggle-recommended-${mapping.serviceId}`}
                    accessibilityRole="button"
                    disabled={!canEdit}
                    onPress={() =>
                      mutations.toggleMappingRecommended.mutate({
                        addonId,
                        serviceId: mapping.serviceId,
                        isRecommended: !mapping.isRecommended,
                      })
                    }
                    style={[
                      styles.recPill,
                      {
                        backgroundColor: mapping.isRecommended
                          ? theme.colors.warningSoft
                          : theme.colors.background,
                        borderColor: mapping.isRecommended
                          ? theme.colors.warning
                          : theme.colors.border,
                        opacity: canEdit ? 1 : 0.75,
                      },
                    ]}
                  >
                    <Star
                      size={13}
                      color={
                        mapping.isRecommended
                          ? theme.colors.warning
                          : theme.colors.textMuted
                      }
                      fill={
                        mapping.isRecommended
                          ? theme.colors.warning
                          : 'transparent'
                      }
                    />
                    <Text
                      style={{
                        color: mapping.isRecommended
                          ? theme.colors.warning
                          : theme.colors.textMuted,
                        fontSize: 11,
                        fontWeight: '700',
                      }}
                    >
                      {mapping.isRecommended ? 'Recommended' : 'Standard'}
                    </Text>
                  </Pressable>

                  {canEdit ? (
                    <SMSButton
                      testID={`addon-remove-mapping-${mapping.serviceId}`}
                      title="Remove"
                      variant="ghost"
                      size="sm"
                      leftIcon={<Trash2 size={14} color={theme.colors.danger} />}
                      onPress={() => setRemovingMapping(mapping)}
                    />
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        )}
      </SMSCard>

      <SMSConfirmationDialog
        testID="addon-remove-mapping-dialog"
        visible={Boolean(removingMapping)}
        destructive
        loading={mutations.removeServiceMapping.isPending}
        title={
          isLastMapping
            ? 'Remove Last Service Mapping?'
            : 'Remove Service Mapping'
        }
        message={
          isLastMapping
            ? `Removing "${removingMapping?.service?.name}" will leave this add-on with zero service mappings. It will immediately become UNIVERSALLY AVAILABLE across all services (this will not delete the add-on). Continue?`
            : `Remove compatibility mapping with "${removingMapping?.service?.name}"? The add-on itself will remain intact.`
        }
        confirmLabel={
          isLastMapping ? 'Make Universal & Remove' : 'Remove Mapping'
        }
        onConfirm={() => void handleConfirmRemove()}
        onCancel={() => setRemovingMapping(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  card: { gap: 12 },
  flex1: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  optionList: { gap: 8 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderWidth: 1,
  },
  mappingCard: {
    padding: 12,
    borderWidth: 1,
    gap: 8,
  },
  mappingTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mappingActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 4,
  },
  recPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
});
