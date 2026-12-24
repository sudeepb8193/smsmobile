import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Edit2,
  Eye,
  Info,
  MoreVertical,
  Plus,
  Power,
  RotateCcw,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import { SMSInfiniteList } from '@/components/layout';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
} from '@/components/ui';
import {
  DEFAULT_RESOURCE_PAGE_LIMIT,
  useInfiniteResourceTypesQuery,
  useResourceMutations,
} from '../hooks/useResources';
import type { ResourceTypeFormPayload, ResourceTypeRecord } from '../types';
import {
  RESOURCE_CATEGORY_LABELS,
  RESOURCE_CATEGORY_OPTIONS,
  ResourceIcon,
} from '../utils/resourceHelpers';
import { ResourceActionSheet } from './ResourceActionSheet';
import { ResourceTypeModal } from './modals/ResourceTypeModal';
import { ResourceTypeDetailModal } from './modals/ResourceTypeDetailModal';

export interface ResourceTypesTabProps {
  organizationId?: string | null;
  canManageTypes?: boolean;
}

const CATEGORY_FILTER_OPTIONS = [
  { value: 'all', label: 'All Categories' },
  ...RESOURCE_CATEGORY_OPTIONS,
] as const;

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
] as const;

export function ResourceTypesTab({
  organizationId,
  canManageTypes = false,
}: ResourceTypesTabProps) {
  const theme = useSmsTheme();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingType, setEditingType] = useState<ResourceTypeRecord | null>(
    null,
  );
  const [detailTypeId, setDetailTypeId] = useState<string | null>(null);
  const [actionTarget, setActionTarget] = useState<ResourceTypeRecord | null>(
    null,
  );
  const [deleteCandidate, setDeleteCandidate] =
    useState<ResourceTypeRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const typesQuery = useInfiniteResourceTypesQuery(organizationId, {
    search: debouncedSearch,
    category,
    status,
    limit: DEFAULT_RESOURCE_PAGE_LIMIT,
  });

  const mutations = useResourceMutations(organizationId);

  const items = useMemo(
    () => typesQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [typesQuery.data],
  );
  const totalCount = typesQuery.data?.pages[0]?.total ?? items.length;
  const hasFilters = Boolean(
    searchInput || category !== 'all' || status !== 'all',
  );

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategory('all');
    setStatus('all');
  };

  const handleSave = async (payload: ResourceTypeFormPayload) => {
    if (editingType) {
      await mutations.updateResourceType.mutateAsync({
        id: editingType.id,
        dto: payload,
      });
    } else {
      await mutations.createResourceType.mutateAsync(payload);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteCandidate) return;
    try {
      await mutations.deleteResourceType.mutateAsync(deleteCandidate.id);
    } finally {
      setDeleteCandidate(null);
    }
  };

  const renderCard = useCallback(
    (row: ResourceTypeRecord) => (
      <SMSCard
        testID={`resource-type-card-${row.id}`}
        variant="elevated"
        style={styles.card}
        onPress={() => setDetailTypeId(row.id)}
      >
        <View style={styles.cardTop}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: theme.colors.primarySoft,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <ResourceIcon
              iconKey={row.iconKey}
              category={row.category}
              size={20}
              color={theme.colors.primary}
            />
          </View>

          <View style={styles.flex1}>
            <Text
              numberOfLines={1}
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {row.name}
            </Text>
            <View style={styles.badges}>
              <SMSBadge
                label={RESOURCE_CATEGORY_LABELS[row.category] || row.category}
                variant="neutral"
                size="sm"
              />
              <SMSBadge
                label={row.status === 'active' ? 'Active' : 'Inactive'}
                variant={row.status === 'active' ? 'success' : 'danger'}
                size="sm"
              />
            </View>
          </View>

          <Pressable
            testID={`resource-type-actions-${row.id}`}
            accessibilityRole="button"
            accessibilityLabel={`Actions for ${row.name}`}
            onPress={() => setActionTarget(row)}
            style={styles.moreBtn}
          >
            <MoreVertical size={18} color={theme.colors.textSecondary} />
          </Pressable>
        </View>

        {row.description ? (
          <Text
            numberOfLines={2}
            style={{
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
              lineHeight: 16,
            }}
          >
            {row.description}
          </Text>
        ) : null}

        <View style={styles.metricsRow}>
          <View
            style={[
              styles.metricPill,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
              Resources
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 14,
                fontWeight: '800',
                fontFamily: 'monospace',
              }}
            >
              {row.physicalResourceCount ?? 0}
            </Text>
          </View>
          <View
            style={[
              styles.metricPill,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
              Services
            </Text>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: 14,
                fontWeight: '800',
                fontFamily: 'monospace',
              }}
            >
              {row.serviceMappingCount ?? 0}
            </Text>
          </View>
        </View>
      </SMSCard>
    ),
    [theme],
  );

  const listHeader = (
    <View style={styles.headerStack}>
      {!canManageTypes ? (
        <View
          testID="resource-types-readonly-notice"
          style={[
            styles.infoBanner,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <Info size={14} color={theme.colors.primary} />
          <Text
            style={{
              flex: 1,
              color: theme.colors.textMuted,
              fontSize: 11,
              lineHeight: 16,
            }}
          >
            Resource types are organization-wide definitions managed by Owners and
            Super Admins (read-only view).
          </Text>
        </View>
      ) : (
        <SMSButton
          testID="add-resource-type-btn"
          title="Add Resource Type"
          variant="primary"
          leftIcon={<Plus size={15} color={theme.colors.onPrimary} />}
          onPress={() => {
            setEditingType(null);
            setModalOpen(true);
          }}
          fullWidth
        />
      )}

      <SMSSearchInput
        testID="resource-types-search"
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder="Search resource types..."
      />

      <View style={styles.filterRow}>
        <View style={styles.flex1}>
          <SMSDropdown
            testID="resource-types-category-filter"
            options={CATEGORY_FILTER_OPTIONS}
            value={category}
            onChange={setCategory}
          />
        </View>
        <View style={styles.flex1}>
          <SMSDropdown
            testID="resource-types-status-filter"
            options={STATUS_FILTER_OPTIONS}
            value={status}
            onChange={setStatus}
          />
        </View>
        {hasFilters ? (
          <SMSIconButton
            accessibilityLabel="Reset filters"
            variant="outline"
            onPress={handleResetFilters}
            icon={<RotateCcw size={16} color={theme.colors.primary} />}
          />
        ) : null}
      </View>
    </View>
  );

  return (
    <View testID="resource-types-tab" style={styles.container}>
      <SMSInfiniteList<ResourceTypeRecord>
        testID="resource-types-infinite-list"
        data={items}
        totalCount={totalCount}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => renderCard(item)}
        listHeader={listHeader}
        isLoading={typesQuery.isLoading}
        isError={typesQuery.isError}
        error={typesQuery.error}
        isRefetching={typesQuery.isRefetching && !typesQuery.isFetchingNextPage}
        onRefresh={() => void typesQuery.refetch()}
        hasNextPage={Boolean(typesQuery.hasNextPage)}
        isFetchingNextPage={typesQuery.isFetchingNextPage}
        isFetchNextPageError={typesQuery.isFetchNextPageError}
        onRetryNextPage={() => void typesQuery.fetchNextPage()}
        onLoadMore={() => {
          if (typesQuery.hasNextPage && !typesQuery.isFetchingNextPage) {
            void typesQuery.fetchNextPage();
          }
        }}
        emptyTitle="No resource types match your filter"
        emptyDescription={
          hasFilters
            ? 'Try adjusting your search or filter criteria.'
            : 'Create organization-wide resource types to categorize rooms, chairs, beds, and equipment.'
        }
        emptyActionLabel={canManageTypes ? 'Add Resource Type' : undefined}
        onEmptyAction={
          canManageTypes
            ? () => {
                setEditingType(null);
                setModalOpen(true);
              }
            : undefined
        }
      />

      <ResourceActionSheet
        visible={Boolean(actionTarget)}
        title={actionTarget?.name ?? 'Resource Type Actions'}
        items={
          actionTarget
            ? [
                {
                  key: 'view',
                  label: 'View Details',
                  icon: <Eye size={17} color={theme.colors.primary} />,
                  onPress: () => setDetailTypeId(actionTarget.id),
                },
                ...(canManageTypes
                  ? [
                      {
                        key: 'edit',
                        label: 'Edit Resource Type',
                        icon: <Edit2 size={17} color={theme.colors.primary} />,
                        onPress: () => {
                          setEditingType(actionTarget);
                          setModalOpen(true);
                        },
                      },
                      {
                        key: 'toggle',
                        label:
                          actionTarget.status === 'active'
                            ? 'Deactivate'
                            : 'Activate',
                        icon: <Power size={17} color={theme.colors.warning} />,
                        onPress: () =>
                          void mutations.updateResourceTypeStatus.mutateAsync({
                            id: actionTarget.id,
                            status:
                              actionTarget.status === 'active'
                                ? 'inactive'
                                : 'active',
                          }),
                      },
                      {
                        key: 'delete',
                        label: 'Delete Resource Type',
                        icon: <Trash2 size={17} color={theme.colors.danger} />,
                        danger: true,
                        onPress: () => setDeleteCandidate(actionTarget),
                      },
                    ]
                  : []),
              ]
            : []
        }
        onClose={() => setActionTarget(null)}
      />

      <ResourceTypeModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        initialData={editingType}
        loading={
          mutations.createResourceType.isPending ||
          mutations.updateResourceType.isPending
        }
      />

      <ResourceTypeDetailModal
        visible={Boolean(detailTypeId)}
        onClose={() => setDetailTypeId(null)}
        organizationId={organizationId}
        resourceTypeId={detailTypeId}
      />

      <SMSConfirmationDialog
        testID="delete-resource-type-dialog"
        visible={Boolean(deleteCandidate)}
        destructive
        loading={mutations.deleteResourceType.isPending}
        title="Delete Resource Type"
        message={`Delete "${deleteCandidate?.name}"? Resource types with linked physical resources or service mappings cannot be deleted — deactivate them instead.`}
        confirmLabel="Delete"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteCandidate(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerStack: { gap: 10 },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderWidth: 1,
  },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex1: { flex: 1 },
  card: { gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 42,
    height: 42,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  moreBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: { flexDirection: 'row', gap: 8 },
  metricPill: {
    flex: 1,
    padding: 8,
    borderWidth: 1,
    gap: 2,
  },
});
