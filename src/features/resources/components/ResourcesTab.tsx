import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Building2,
  CalendarOff,
  CopyPlus,
  Edit2,
  Eye,
  MoreVertical,
  Plus,
  RotateCcw,
  Trash2,
  Wrench,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import { SMSInfiniteList } from '@/components/layout';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
  SMSModal,
} from '@/components/ui';
import {
  DEFAULT_RESOURCE_PAGE_LIMIT,
  useInfiniteResourcesQuery,
  useResourceMutations,
  useResourceTypesSelectQuery,
} from '../hooks/useResources';
import type {
  BulkCreateResourcesPayload,
  CreateResourcePayload,
  ResourceBranchRef,
  ResourceRecord,
  ResourceStatus,
  UpdateResourcePayload,
} from '../types';
import {
  RESOURCE_STATUS_META,
  RESOURCE_STATUS_OPTIONS,
  ResourceIcon,
} from '../utils/resourceHelpers';
import { ResourceActionSheet } from './ResourceActionSheet';
import { ResourceModal } from './modals/ResourceModal';
import { BulkCreateResourceModal } from './modals/BulkCreateResourceModal';

export interface ResourcesTabProps {
  organizationId?: string | null;
  branches?: readonly ResourceBranchRef[];
  activeBranchId?: string;
  allowBranchSelect?: boolean;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canManageMaintenance?: boolean;
  onQuickBlockResource?: (resource: ResourceRecord) => void;
  onQuickLogMaintenance?: (resource: ResourceRecord) => void;
}

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  ...RESOURCE_STATUS_OPTIONS,
] as const;

export function ResourcesTab({
  organizationId,
  branches = [],
  activeBranchId = '',
  allowBranchSelect = false,
  canCreate = false,
  canEdit = false,
  canDelete = false,
  canManageMaintenance = false,
  onQuickBlockResource,
  onQuickLogMaintenance,
}: ResourcesTabProps) {
  const router = useRouter();
  const theme = useSmsTheme();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState(activeBranchId || 'all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [resourceModalOpen, setResourceModalOpen] = useState(false);
  const [editingResource, setEditingResource] =
    useState<ResourceRecord | null>(null);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [actionTarget, setActionTarget] = useState<ResourceRecord | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<ResourceRecord | null>(
    null,
  );
  const [retireCandidate, setRetireCandidate] = useState<ResourceRecord | null>(
    null,
  );
  const [retireConflicts, setRetireConflicts] = useState<
    Record<string, unknown>[]
  >([]);
  const [maintenancePromptResource, setMaintenancePromptResource] =
    useState<ResourceRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const resolvedBranchId = allowBranchSelect
    ? branchFilter !== 'all'
      ? branchFilter
      : ''
    : activeBranchId || branches[0]?.id || '';
  const effectiveBranchParam = resolvedBranchId || undefined;

  const typesQuery = useResourceTypesSelectQuery(organizationId);
  const resourceTypes = typesQuery.data?.items || [];

  const resourcesQuery = useInfiniteResourcesQuery(
    organizationId,
    effectiveBranchParam,
    {
      search: debouncedSearch,
      resourceTypeId: typeFilter,
      status: statusFilter,
      limit: DEFAULT_RESOURCE_PAGE_LIMIT,
    },
  );

  const mutations = useResourceMutations(organizationId);

  const items = useMemo(
    () => resourcesQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [resourcesQuery.data],
  );
  const firstPage = resourcesQuery.data?.pages[0];
  const totalCount = firstPage?.total ?? items.length;
  const summary = firstPage?.summary || {
    active: 0,
    under_maintenance: 0,
    retired: 0,
    total: 0,
  };

  const hasFilters = Boolean(
    searchInput ||
      typeFilter !== 'all' ||
      statusFilter !== 'all' ||
      (allowBranchSelect && branchFilter !== 'all'),
  );

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setTypeFilter('all');
    setStatusFilter('all');
    if (allowBranchSelect) setBranchFilter('all');
  };

  const handleSaveResource = async (
    payload: CreateResourcePayload | UpdateResourcePayload,
  ) => {
    if (editingResource) {
      await mutations.updateResource.mutateAsync({
        id: editingResource.id,
        dto: payload as UpdateResourcePayload,
      });
    } else {
      await mutations.createResource.mutateAsync(
        payload as CreateResourcePayload,
      );
    }
  };

  const handleBulkSave = async (payload: BulkCreateResourcesPayload) => {
    await mutations.bulkCreateResources.mutateAsync(payload);
  };

  const handleStatusChange = useCallback(
    async (resource: ResourceRecord, nextStatus: ResourceStatus) => {
      if (nextStatus === resource.status) return;
      if (nextStatus === 'retired') {
        setRetireConflicts([]);
        setRetireCandidate(resource);
        return;
      }

      const res = await mutations.updateResourceStatus.mutateAsync({
        id: resource.id,
        dto: { status: nextStatus },
      });

      if (nextStatus === 'under_maintenance' && canManageMaintenance) {
        setMaintenancePromptResource(res?.resource || resource);
      }
    },
    [canManageMaintenance, mutations.updateResourceStatus],
  );

  const handleConfirmRetire = async () => {
    if (!retireCandidate) return;
    try {
      await mutations.updateResourceStatus.mutateAsync({
        id: retireCandidate.id,
        dto: { status: 'retired' },
      });
      setRetireCandidate(null);
      setRetireConflicts([]);
    } catch (err) {
      const details = normalizeApiError(err).details as
        | { affectedAppointments?: Record<string, unknown>[] }
        | undefined;
      setRetireConflicts(
        Array.isArray(details?.affectedAppointments)
          ? details.affectedAppointments
          : [],
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteCandidate) return;
    try {
      await mutations.deleteResource.mutateAsync(deleteCandidate.id);
    } finally {
      setDeleteCandidate(null);
    }
  };

  const renderCard = useCallback(
    (row: ResourceRecord) => {
      const meta =
        RESOURCE_STATUS_META[row.status] || RESOURCE_STATUS_META.active;

      return (
        <SMSCard
          testID={`resource-card-${row.id}`}
          variant="elevated"
          style={styles.card}
          onPress={() => router.push(`/(staff)/resources/${row.id}` as never)}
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
                iconKey={row.resourceType?.iconKey}
                category={row.resourceType?.category}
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
                {row.label}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                  marginTop: 2,
                }}
              >
                {row.resourceType?.name || 'Resource'}
              </Text>
            </View>

            <SMSBadge
              label={`${row.capacity} ${row.capacity === 1 ? 'slot' : 'slots'}`}
              variant="neutral"
              size="sm"
            />
          </View>

          <View style={styles.branchRow}>
            <Building2 size={13} color={theme.colors.primary} />
            <Text
              numberOfLines={1}
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
              }}
            >
              {row.branch?.name || '—'}
              {row.branch?.code ? ` (${row.branch.code})` : ''}
            </Text>
          </View>

          {row.notes ? (
            <Text
              numberOfLines={2}
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 16,
              }}
            >
              {row.notes}
            </Text>
          ) : null}

          <View
            style={[
              styles.cardFooter,
              { borderTopColor: theme.colors.borderSubtle },
            ]}
          >
            <View style={styles.statusCol}>
              {!canEdit || row.status === 'retired' ? (
                <SMSBadge label={meta.label} variant={meta.variant} size="sm" />
              ) : (
                <SMSDropdown<ResourceStatus>
                  testID={`resource-status-select-${row.id}`}
                  options={RESOURCE_STATUS_OPTIONS}
                  value={row.status}
                  onChange={(val) => void handleStatusChange(row, val)}
                />
              )}
            </View>

            <Pressable
              testID={`resource-actions-${row.id}`}
              accessibilityRole="button"
              accessibilityLabel={`Actions for ${row.label}`}
              onPress={() => setActionTarget(row)}
              style={styles.moreBtn}
            >
              <MoreVertical size={18} color={theme.colors.textSecondary} />
            </Pressable>
          </View>
        </SMSCard>
      );
    },
    [canEdit, handleStatusChange, router, theme],
  );

  const listHeader = (
    <View style={styles.headerStack}>
      {/* Status Summary Strip */}
      <View style={styles.summaryRow}>
        <SMSBadge label={`Total: ${summary.total}`} variant="neutral" size="sm" />
        <SMSBadge label={`Active: ${summary.active}`} variant="success" size="sm" />
        <SMSBadge
          label={`Under Maint: ${summary.under_maintenance}`}
          variant="warning"
          size="sm"
        />
        <SMSBadge label={`Retired: ${summary.retired}`} variant="danger" size="sm" />
      </View>

      {canCreate ? (
        <View style={styles.actionBtnsRow}>
          <SMSButton
            testID="resources-add-btn"
            title="Add Resource"
            variant="primary"
            size="sm"
            leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
            onPress={() => {
              setEditingResource(null);
              setResourceModalOpen(true);
            }}
            style={styles.flex1}
          />
          <SMSButton
            testID="resources-bulk-add-btn"
            title="Bulk Add"
            variant="outline"
            size="sm"
            leftIcon={<CopyPlus size={14} color={theme.colors.primary} />}
            onPress={() => setBulkModalOpen(true)}
            style={styles.flex1}
          />
        </View>
      ) : null}

      <SMSSearchInput
        testID="resources-search-input"
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder="Search resources..."
      />

      {allowBranchSelect && branches.length > 0 ? (
        <SMSDropdown
          testID="resources-branch-filter"
          options={[
            { value: 'all', label: 'All Permitted Branches' },
            ...branches.map((b) => ({ value: b.id, label: b.name })),
          ]}
          value={branchFilter}
          onChange={setBranchFilter}
        />
      ) : null}

      <View style={styles.filterRow}>
        <View style={styles.flex1}>
          <SMSDropdown
            testID="resources-type-filter"
            options={[
              { value: 'all', label: 'All Resource Types' },
              ...resourceTypes.map((t) => ({ value: t.id, label: t.name })),
            ]}
            value={typeFilter}
            onChange={setTypeFilter}
          />
        </View>

        <View style={styles.flex1}>
          <SMSDropdown
            testID="resources-status-filter"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={setStatusFilter}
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
    <View testID="resources-tab" style={styles.container}>
      <SMSInfiniteList<ResourceRecord>
        testID="resources-infinite-list"
        data={items}
        totalCount={totalCount}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => renderCard(item)}
        listHeader={listHeader}
        isLoading={resourcesQuery.isLoading}
        isError={resourcesQuery.isError}
        error={resourcesQuery.error}
        isRefetching={
          resourcesQuery.isRefetching && !resourcesQuery.isFetchingNextPage
        }
        onRefresh={() => void resourcesQuery.refetch()}
        hasNextPage={Boolean(resourcesQuery.hasNextPage)}
        isFetchingNextPage={resourcesQuery.isFetchingNextPage}
        isFetchNextPageError={resourcesQuery.isFetchNextPageError}
        onRetryNextPage={() => void resourcesQuery.fetchNextPage()}
        onLoadMore={() => {
          if (resourcesQuery.hasNextPage && !resourcesQuery.isFetchingNextPage) {
            void resourcesQuery.fetchNextPage();
          }
        }}
        emptyTitle="No physical resources registered"
        emptyDescription={
          hasFilters
            ? 'No resources match your current filters.'
            : 'Create physical chairs, rooms, beds, or stations for this branch.'
        }
        emptyActionLabel={canCreate ? 'Add Resource' : undefined}
        onEmptyAction={
          canCreate
            ? () => {
                setEditingResource(null);
                setResourceModalOpen(true);
              }
            : undefined
        }
      />

      <ResourceActionSheet
        visible={Boolean(actionTarget)}
        title={actionTarget?.label ?? 'Resource Actions'}
        subtitle={actionTarget?.branch?.name ?? undefined}
        items={
          actionTarget
            ? [
                {
                  key: 'view',
                  label: 'View Details',
                  icon: <Eye size={17} color={theme.colors.primary} />,
                  onPress: () =>
                    router.push(
                      `/(staff)/resources/${actionTarget.id}` as never,
                    ),
                },
                ...(canEdit && actionTarget.status !== 'retired'
                  ? [
                      {
                        key: 'edit',
                        label: 'Edit Resource',
                        icon: <Edit2 size={17} color={theme.colors.primary} />,
                        onPress: () => {
                          setEditingResource(actionTarget);
                          setResourceModalOpen(true);
                        },
                      },
                      ...(onQuickBlockResource
                        ? [
                            {
                              key: 'block',
                              label: 'Block Time',
                              icon: (
                                <CalendarOff
                                  size={17}
                                  color={theme.colors.warning}
                                />
                              ),
                              onPress: () => onQuickBlockResource(actionTarget),
                            },
                          ]
                        : []),
                      ...(canManageMaintenance && onQuickLogMaintenance
                        ? [
                            {
                              key: 'maintenance',
                              label: 'Log Maintenance',
                              icon: (
                                <Wrench size={17} color={theme.colors.info} />
                              ),
                              onPress: () =>
                                onQuickLogMaintenance(actionTarget),
                            },
                          ]
                        : []),
                    ]
                  : []),
                ...(canDelete
                  ? [
                      {
                        key: 'delete',
                        label: 'Delete Resource',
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

      <ResourceModal
        visible={resourceModalOpen}
        onClose={() => setResourceModalOpen(false)}
        onSubmit={handleSaveResource}
        initialData={editingResource}
        resourceTypes={resourceTypes}
        branches={branches}
        defaultBranchId={resolvedBranchId || activeBranchId}
        allowBranchSelect={allowBranchSelect}
        loading={
          mutations.createResource.isPending ||
          mutations.updateResource.isPending
        }
      />

      <BulkCreateResourceModal
        visible={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        onSubmit={handleBulkSave}
        resourceTypes={resourceTypes}
        branches={branches}
        defaultBranchId={resolvedBranchId || activeBranchId}
        allowBranchSelect={allowBranchSelect}
        loading={mutations.bulkCreateResources.isPending}
      />

      <SMSConfirmationDialog
        testID="delete-resource-dialog"
        visible={Boolean(deleteCandidate)}
        destructive
        loading={mutations.deleteResource.isPending}
        title="Delete Resource"
        message={`Delete "${deleteCandidate?.label}"? Resources with historical bookings or active maintenance records cannot be deleted and should be Retired instead.`}
        confirmLabel="Delete Resource"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteCandidate(null)}
      />

      {/* Retire Confirmation + Conflict Display */}
      <SMSModal
        testID="retire-resource-modal"
        visible={Boolean(retireCandidate)}
        onClose={() => {
          setRetireCandidate(null);
          setRetireConflicts([]);
        }}
        title={`Retire "${retireCandidate?.label}"?`}
        footer={
          <View style={styles.footerRow}>
            <SMSButton
              title="Cancel"
              variant="outline"
              onPress={() => {
                setRetireCandidate(null);
                setRetireConflicts([]);
              }}
              style={styles.flex1}
            />
            <SMSButton
              testID="confirm-retire-resource-btn"
              title="Confirm Retire"
              variant="danger"
              loading={mutations.updateResourceStatus.isPending}
              onPress={() => void handleConfirmRetire()}
              style={styles.flex1}
            />
          </View>
        }
      >
        <View style={styles.retireBody}>
          <Text
            style={{
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSizes.xs,
              lineHeight: 18,
            }}
          >
            Retiring a resource is permanent. It removes{' '}
            <Text style={{ fontWeight: '700' }}>
              {retireCandidate?.label}
            </Text>{' '}
            from all future bookings while preserving historical records.
          </Text>

          {retireConflicts.length > 0 ? (
            <View
              testID="retire-conflicts-box"
              style={[
                styles.conflictBox,
                {
                  backgroundColor: theme.colors.dangerSoft,
                  borderColor: theme.colors.danger,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              <Text
                style={{
                  color: theme.colors.danger,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                Retirement blocked: {retireConflicts.length} future
                appointment(s) must be reassigned first:
              </Text>
              {retireConflicts.map((c, idx) => (
                <Text
                  key={idx}
                  style={{
                    color: theme.colors.danger,
                    fontSize: 11,
                    fontFamily: 'monospace',
                  }}
                >
                  • {String(c.appointmentDate || '')} {String(c.startTime || '')}
                  –{String(c.endTime || '')} (
                  {String(c.customerName || c.appointmentId || '')})
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      </SMSModal>

      {/* Under Maintenance -> Offer to Log Maintenance Event */}
      <SMSConfirmationDialog
        testID="maintenance-reason-prompt-dialog"
        visible={Boolean(maintenancePromptResource)}
        title="Log Maintenance Reason?"
        message={`"${maintenancePromptResource?.label}" is now Under Maintenance. Would you like to create a maintenance log for this resource now?`}
        confirmLabel="Log Maintenance"
        cancelLabel="Later"
        onConfirm={() => {
          const target = maintenancePromptResource;
          setMaintenancePromptResource(null);
          if (target) onQuickLogMaintenance?.(target);
        }}
        onCancel={() => setMaintenancePromptResource(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerStack: { gap: 10 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actionBtnsRow: { flexDirection: 'row', gap: 8 },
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
  branchRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  statusCol: { flex: 1 },
  moreBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRow: { flexDirection: 'row', gap: 12 },
  retireBody: { gap: 10 },
  conflictBox: { padding: 10, borderWidth: 1, gap: 4 },
});
