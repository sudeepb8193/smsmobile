import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CheckCircle2,
  DollarSign,
  Edit2,
  MoreVertical,
  Plus,
  RotateCcw,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDatePicker, SMSDropdown, SMSSearchInput } from '@/components/forms';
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
  useInfiniteMaintenanceLogsQuery,
  useResourceMutations,
  useResourcesSelectQuery,
} from '../hooks/useResources';
import type {
  MaintenanceMutationPayload,
  ResourceBranchRef,
  ResourceMaintenanceLogRecord,
} from '../types';
import {
  MAINTENANCE_STATUS_META,
  MAINTENANCE_STATUS_OPTIONS,
  MAINTENANCE_TYPE_META,
  MAINTENANCE_TYPE_OPTIONS,
  formatDateNice,
  parseIsoDate,
  toIsoDateString,
} from '../utils/resourceHelpers';
import { ResourceActionSheet } from './ResourceActionSheet';
import { MaintenanceLogModal } from './modals/MaintenanceLogModal';

export interface ResourceMaintenanceTabProps {
  organizationId?: string | null;
  branches?: readonly ResourceBranchRef[];
  activeBranchId?: string;
  allowBranchSelect?: boolean;
  canManageMaintenance?: boolean;
  initialResourceId?: string;
  openModalSignal?: boolean;
  onClearModalSignal?: () => void;
}

const TYPE_FILTER_OPTIONS = [
  { value: 'all', label: 'All Types' },
  ...MAINTENANCE_TYPE_OPTIONS,
] as const;

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  ...MAINTENANCE_STATUS_OPTIONS,
] as const;

export function ResourceMaintenanceTab({
  organizationId,
  branches = [],
  activeBranchId = '',
  allowBranchSelect = false,
  canManageMaintenance = false,
  initialResourceId = '',
  openModalSignal = false,
  onClearModalSignal,
}: ResourceMaintenanceTabProps) {
  const theme = useSmsTheme();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState(activeBranchId || 'all');
  const [resourceFilter, setResourceFilter] = useState(
    initialResourceId || 'all',
  );
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [modalOpen, setModalOpen] = useState(Boolean(openModalSignal));
  const [editingLog, setEditingLog] =
    useState<ResourceMaintenanceLogRecord | null>(null);
  const [actionTarget, setActionTarget] =
    useState<ResourceMaintenanceLogRecord | null>(null);
  const [reactivatePromptLog, setReactivatePromptLog] =
    useState<ResourceMaintenanceLogRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const effectiveBranchParam = allowBranchSelect
    ? branchFilter !== 'all'
      ? branchFilter
      : undefined
    : activeBranchId || branches[0]?.id || undefined;

  const resourcesSelectQuery = useResourcesSelectQuery(
    organizationId,
    effectiveBranchParam,
  );
  const resources = resourcesSelectQuery.data?.items || [];

  const maintQuery = useInfiniteMaintenanceLogsQuery(
    organizationId,
    effectiveBranchParam,
    {
      resourceId: resourceFilter,
      maintenanceType: typeFilter,
      status: statusFilter,
      startDate,
      endDate,
      search: debouncedSearch,
      limit: DEFAULT_RESOURCE_PAGE_LIMIT,
    },
  );

  const mutations = useResourceMutations(organizationId);

  const items = useMemo(
    () => maintQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [maintQuery.data],
  );
  const firstPage = maintQuery.data?.pages[0];
  const totalCount = firstPage?.total ?? items.length;
  const totalCost = firstPage?.totalCost ?? 0;

  const hasFilters = Boolean(
    searchInput ||
      resourceFilter !== 'all' ||
      typeFilter !== 'all' ||
      statusFilter !== 'all' ||
      startDate ||
      endDate ||
      (allowBranchSelect && branchFilter !== 'all'),
  );

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setResourceFilter('all');
    setTypeFilter('all');
    setStatusFilter('all');
    setStartDate('');
    setEndDate('');
    if (allowBranchSelect) setBranchFilter('all');
  };

  const handleSaveMaintenance = async ({
    id,
    dto,
  }: {
    id?: string;
    dto: MaintenanceMutationPayload;
  }) => {
    const res = id
      ? await mutations.updateMaintenanceLog.mutateAsync({ id, dto })
      : await mutations.createMaintenanceLog.mutateAsync(dto);

    if (res?.requiresReactivationConfirmation && res?.maintenanceLog) {
      setReactivatePromptLog(res.maintenanceLog);
    }
    onClearModalSignal?.();
  };

  const handleQuickComplete = async (row: ResourceMaintenanceLogRecord) => {
    const res = await mutations.updateMaintenanceStatus.mutateAsync({
      id: row.id,
      dto: {
        status: 'completed',
        endDate: row.endDate || toIsoDateString(new Date()),
      },
    });
    if (res?.requiresReactivationConfirmation) {
      setReactivatePromptLog(res.maintenanceLog || row);
    }
  };

  const handleConfirmReactivate = async (shouldReactivate: boolean) => {
    if (!reactivatePromptLog) return;
    const target = reactivatePromptLog;
    setReactivatePromptLog(null);
    if (shouldReactivate) {
      await mutations.updateMaintenanceStatus.mutateAsync({
        id: target.id,
        dto: {
          status: 'completed',
          reactivateResource: true,
        },
      });
    }
  };

  const renderCard = useCallback(
    (row: ResourceMaintenanceLogRecord) => {
      const tm =
        MAINTENANCE_TYPE_META[row.maintenanceType] ||
        MAINTENANCE_TYPE_META.scheduled;
      const sm =
        MAINTENANCE_STATUS_META[row.status] || MAINTENANCE_STATUS_META.open;

      return (
        <SMSCard
          testID={`maintenance-card-${row.id}`}
          variant="elevated"
          style={styles.card}
        >
          <View style={styles.cardTop}>
            <View style={styles.badges}>
              <SMSBadge label={tm.label} variant={tm.variant} size="sm" />
              <SMSBadge label={sm.label} variant={sm.variant} size="sm" />
            </View>

            {canManageMaintenance ? (
              <Pressable
                testID={`maintenance-actions-${row.id}`}
                accessibilityRole="button"
                onPress={() => setActionTarget(row)}
                style={styles.moreBtn}
              >
                <MoreVertical size={18} color={theme.colors.textSecondary} />
              </Pressable>
            ) : null}
          </View>

          <View>
            <Text
              numberOfLines={1}
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: '700',
              }}
            >
              {row.resource?.label || 'Resource'}
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              {row.resource?.branch?.name || ''}
              {row.resource?.resourceType?.name
                ? ` • ${row.resource.resourceType.name}`
                : ''}
            </Text>
          </View>

          {row.reportedIssue ? (
            <Text
              numberOfLines={2}
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 16,
              }}
            >
              {row.reportedIssue}
            </Text>
          ) : null}

          <View style={styles.metaGrid}>
            <View
              style={[
                styles.metaPill,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.borderSubtle,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                Cost
              </Text>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 13,
                  fontWeight: '800',
                  fontFamily: 'monospace',
                }}
              >
                {row.costAmount !== null && row.costAmount !== undefined
                  ? Number(row.costAmount).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                  : '—'}
              </Text>
            </View>
            <View
              style={[
                styles.metaPill,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.borderSubtle,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                Vendor
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: 12,
                  fontWeight: '600',
                }}
              >
                {row.vendorName || 'Internal'}
              </Text>
            </View>
          </View>

          <View style={styles.datesRow}>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 11,
                fontFamily: 'monospace',
              }}
            >
              Start: {formatDateNice(row.startDate)}
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 11,
                fontFamily: 'monospace',
              }}
            >
              End: {row.endDate ? formatDateNice(row.endDate) : 'Ongoing'}
            </Text>
          </View>
        </SMSCard>
      );
    },
    [canManageMaintenance, theme],
  );

  const listHeader = (
    <View style={styles.headerStack}>
      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.spendRow}>
          <View
            style={[
              styles.spendIcon,
              {
                backgroundColor: theme.colors.infoSoft,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <DollarSign size={18} color={theme.colors.info} />
          </View>
          <View style={styles.flex1}>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 10,
                fontWeight: '700',
                textTransform: 'uppercase',
              }}
            >
              Filtered Maintenance Spend
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 18,
                fontWeight: '800',
                fontFamily: 'monospace',
              }}
            >
              {Number(totalCost).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
          </View>
          {canManageMaintenance ? (
            <SMSButton
              testID="maintenance-log-btn"
              title="Log Maintenance"
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
              onPress={() => {
                setEditingLog(null);
                setModalOpen(true);
              }}
            />
          ) : null}
        </View>
      </SMSCard>

      <SMSSearchInput
        testID="maintenance-search-input"
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder="Search issue, vendor..."
      />

      {allowBranchSelect && branches.length > 0 ? (
        <SMSDropdown
          testID="maintenance-branch-filter"
          options={[
            { value: 'all', label: 'All Permitted Branches' },
            ...branches.map((b) => ({ value: b.id, label: b.name })),
          ]}
          value={branchFilter}
          onChange={(val) => {
            setBranchFilter(val);
            setResourceFilter('all');
          }}
        />
      ) : null}

      <View style={styles.filterRow}>
        <View style={styles.flex1}>
          <SMSDropdown
            testID="maintenance-resource-filter"
            options={[
              { value: 'all', label: 'All Resources' },
              ...resources.map((r) => ({ value: r.id, label: r.label })),
            ]}
            value={resourceFilter}
            onChange={setResourceFilter}
          />
        </View>
        <View style={styles.flex1}>
          <SMSDropdown
            testID="maintenance-type-filter"
            options={TYPE_FILTER_OPTIONS}
            value={typeFilter}
            onChange={setTypeFilter}
          />
        </View>
      </View>

      <View style={styles.filterRow}>
        <View style={styles.flex1}>
          <SMSDropdown
            testID="maintenance-status-filter"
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

      <View style={styles.filterRow}>
        <View style={styles.flex1}>
          <SMSDatePicker
            testID="maintenance-from-date"
            placeholder="From"
            value={parseIsoDate(startDate)}
            onChange={(d) => setStartDate(toIsoDateString(d))}
          />
        </View>
        <View style={styles.flex1}>
          <SMSDatePicker
            testID="maintenance-to-date"
            placeholder="To"
            value={parseIsoDate(endDate)}
            onChange={(d) => setEndDate(toIsoDateString(d))}
          />
        </View>
      </View>
    </View>
  );

  return (
    <View testID="resource-maintenance-tab" style={styles.container}>
      <SMSInfiniteList<ResourceMaintenanceLogRecord>
        testID="maintenance-infinite-list"
        data={items}
        totalCount={totalCount}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => renderCard(item)}
        listHeader={listHeader}
        isLoading={maintQuery.isLoading}
        isError={maintQuery.isError}
        error={maintQuery.error}
        isRefetching={maintQuery.isRefetching && !maintQuery.isFetchingNextPage}
        onRefresh={() => void maintQuery.refetch()}
        hasNextPage={Boolean(maintQuery.hasNextPage)}
        isFetchingNextPage={maintQuery.isFetchingNextPage}
        isFetchNextPageError={maintQuery.isFetchNextPageError}
        onRetryNextPage={() => void maintQuery.fetchNextPage()}
        onLoadMore={() => {
          if (maintQuery.hasNextPage && !maintQuery.isFetchingNextPage) {
            void maintQuery.fetchNextPage();
          }
        }}
        emptyTitle="No maintenance events recorded"
        emptyDescription={
          hasFilters
            ? 'No maintenance events match your current filters.'
            : 'Log scheduled servicing, breakdowns, or inspections for branch resources.'
        }
        emptyActionLabel={canManageMaintenance ? 'Log Maintenance' : undefined}
        onEmptyAction={
          canManageMaintenance
            ? () => {
                setEditingLog(null);
                setModalOpen(true);
              }
            : undefined
        }
      />

      <ResourceActionSheet
        visible={Boolean(actionTarget)}
        title={actionTarget?.resource?.label ?? 'Maintenance Actions'}
        items={
          actionTarget
            ? [
                ...(canManageMaintenance && actionTarget.status !== 'completed'
                  ? [
                      {
                        key: 'complete',
                        label: 'Mark Completed',
                        icon: (
                          <CheckCircle2 size={17} color={theme.colors.success} />
                        ),
                        onPress: () => void handleQuickComplete(actionTarget),
                      },
                    ]
                  : []),
                ...(canManageMaintenance
                  ? [
                      {
                        key: 'edit',
                        label: 'Edit Maintenance Event',
                        icon: <Edit2 size={17} color={theme.colors.primary} />,
                        onPress: () => {
                          setEditingLog(actionTarget);
                          setModalOpen(true);
                        },
                      },
                    ]
                  : []),
              ]
            : []
        }
        onClose={() => setActionTarget(null)}
      />

      <MaintenanceLogModal
        visible={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingLog(null);
          onClearModalSignal?.();
        }}
        onSubmit={handleSaveMaintenance}
        initialData={editingLog}
        resources={resources}
        defaultResourceId={initialResourceId}
        loading={
          mutations.createMaintenanceLog.isPending ||
          mutations.updateMaintenanceLog.isPending
        }
      />

      <SMSConfirmationDialog
        testID="reactivate-resource-dialog"
        visible={Boolean(reactivatePromptLog)}
        loading={mutations.updateMaintenanceStatus.isPending}
        title="Return Resource to Active?"
        message={`Maintenance for "${reactivatePromptLog?.resource?.label}" is now Completed, but the resource is still marked Under Maintenance. Should this resource be returned to Active status for bookings?`}
        confirmLabel="Set Active"
        cancelLabel="Keep Under Maintenance"
        onConfirm={() => void handleConfirmReactivate(true)}
        onCancel={() => void handleConfirmReactivate(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerStack: { gap: 10 },
  card: { gap: 10 },
  flex1: { flex: 1 },
  spendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  spendIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badges: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  moreBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaGrid: { flexDirection: 'row', gap: 8 },
  metaPill: { flex: 1, padding: 8, borderWidth: 1, gap: 2 },
  datesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
