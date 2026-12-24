import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit2,
  MoreVertical,
  Plus,
  Repeat,
  RotateCcw,
  Trash2,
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
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import {
  DEFAULT_RESOURCE_PAGE_LIMIT,
  useBranchResourcesAvailabilityQuery,
  useInfiniteResourceBlocksQuery,
  useResourceMutations,
  useResourcesSelectQuery,
  useResourceTypesSelectQuery,
} from '../hooks/useResources';
import type {
  ResourceBlockMutationPayload,
  ResourceBlockRecord,
  ResourceBranchRef,
} from '../types';
import {
  BLOCK_REASON_META,
  BLOCK_REASON_OPTIONS,
  formatDateNice,
  formatTime12,
  minutesToTime24,
  parseIsoDate,
  timeToMinutes,
  toIsoDateString,
} from '../utils/resourceHelpers';
import { ResourceActionSheet } from './ResourceActionSheet';
import {
  ResourceBlockModal,
  type ResourceBlockPrefill,
} from './modals/ResourceBlockModal';

export interface ResourceAvailabilityTabProps {
  organizationId?: string | null;
  branches?: readonly ResourceBranchRef[];
  activeBranchId?: string;
  allowBranchSelect?: boolean;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  initialPrefill?: ResourceBlockPrefill | null;
  onClearInitialPrefill?: () => void;
}

const REASON_FILTER_OPTIONS = [
  { value: 'all', label: 'All Reasons' },
  ...BLOCK_REASON_OPTIONS,
] as const;

export function ResourceAvailabilityTab({
  organizationId,
  branches = [],
  activeBranchId = '',
  allowBranchSelect = false,
  canCreate = false,
  canEdit = false,
  canDelete = false,
  initialPrefill = null,
  onClearInitialPrefill,
}: ResourceAvailabilityTabProps) {
  const theme = useSmsTheme();

  const [branchId, setBranchId] = useState(
    activeBranchId || branches[0]?.id || '',
  );
  const [selectedDate, setSelectedDate] = useState(() =>
    toIsoDateString(new Date()),
  );
  const [typeFilter, setTypeFilter] = useState('all');
  const [reasonFilter, setReasonFilter] = useState('all');
  const [resourceFilter, setResourceFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(Boolean(initialPrefill));
  const [editingBlock, setEditingBlock] =
    useState<Partial<ResourceBlockRecord> | null>(null);
  const [blockPrefill, setBlockPrefill] =
    useState<ResourceBlockPrefill | null>(initialPrefill);
  const [actionTarget, setActionTarget] = useState<ResourceBlockRecord | null>(
    null,
  );
  const [cancelCandidate, setCancelCandidate] =
    useState<ResourceBlockRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const effectiveBranchId = allowBranchSelect
    ? branchId || activeBranchId || branches[0]?.id || ''
    : activeBranchId || branches[0]?.id || '';

  const typesQuery = useResourceTypesSelectQuery(organizationId);
  const resourceTypes = typesQuery.data?.items || [];

  const branchResourcesQuery = useResourcesSelectQuery(
    organizationId,
    effectiveBranchId || undefined,
  );
  const branchResources = branchResourcesQuery.data?.items || [];

  const availabilityQuery = useBranchResourcesAvailabilityQuery(
    organizationId,
    {
      branchId: effectiveBranchId,
      date: selectedDate,
      resourceTypeId: typeFilter !== 'all' ? typeFilter : undefined,
    },
    Boolean(effectiveBranchId),
  );
  const availabilityData = availabilityQuery.data;

  const blocksQuery = useInfiniteResourceBlocksQuery(
    organizationId,
    effectiveBranchId || undefined,
    {
      resourceId: resourceFilter,
      reasonCategory: reasonFilter,
      search: debouncedSearch,
      limit: DEFAULT_RESOURCE_PAGE_LIMIT,
    },
  );

  const mutations = useResourceMutations(organizationId);

  const blocks = useMemo(
    () => blocksQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [blocksQuery.data],
  );
  const totalBlocks = blocksQuery.data?.pages[0]?.total ?? blocks.length;

  const hours = useMemo(() => {
    const startH = availabilityData?.operatingHours
      ? Math.floor(timeToMinutes(availabilityData.operatingHours.start) / 60)
      : 9;
    const endH = availabilityData?.operatingHours
      ? Math.ceil(timeToMinutes(availabilityData.operatingHours.end) / 60)
      : 21;
    const list: number[] = [];
    for (
      let h = Math.max(0, startH);
      h < Math.min(24, Math.max(startH + 1, endH));
      h += 1
    ) {
      list.push(h);
    }
    return list;
  }, [availabilityData]);

  const shiftDay = (delta: number) => {
    const parts = selectedDate.split('-').map(Number);
    const next = new Date(
      Date.UTC(parts[0] || 2026, (parts[1] || 1) - 1, (parts[2] || 1) + delta),
    );
    setSelectedDate(next.toISOString().slice(0, 10));
  };

  const handleSaveBlock = async ({
    id,
    isBulk,
    dto,
  }: {
    id?: string;
    isBulk?: boolean;
    dto: ResourceBlockMutationPayload;
  }) => {
    if (id) {
      await mutations.updateResourceBlock.mutateAsync({ id, dto });
    } else if (isBulk) {
      await mutations.bulkCreateResourceBlocks.mutateAsync(dto);
    } else {
      await mutations.createResourceBlock.mutateAsync(dto);
    }
    onClearInitialPrefill?.();
  };

  const handleConfirmCancel = async () => {
    if (!cancelCandidate) return;
    try {
      await mutations.cancelResourceBlock.mutateAsync(cancelCandidate.id);
    } finally {
      setCancelCandidate(null);
    }
  };

  const hasBlockFilters = Boolean(
    searchInput || resourceFilter !== 'all' || reasonFilter !== 'all',
  );

  const renderBlockCard = useCallback(
    (row: ResourceBlockRecord) => {
      const meta =
        BLOCK_REASON_META[row.reasonCategory] || BLOCK_REASON_META.other;
      return (
        <SMSCard
          testID={`resource-block-card-${row.id}`}
          variant="elevated"
          style={styles.card}
        >
          <View style={styles.cardTop}>
            <View style={styles.flex1}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.md,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {row.resource?.label || 'Resource'}
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                {row.resource?.resourceType?.name || ''} •{' '}
                {row.branch?.name || ''}
              </Text>
            </View>

            {canEdit || canDelete ? (
              <Pressable
                testID={`resource-block-actions-${row.id}`}
                accessibilityRole="button"
                onPress={() => setActionTarget(row)}
                style={styles.moreBtn}
              >
                <MoreVertical size={18} color={theme.colors.textSecondary} />
              </Pressable>
            ) : null}
          </View>

          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.xs,
              fontFamily: 'monospace',
              fontWeight: '700',
            }}
          >
            {formatDateNice(row.blockDate)} • {formatTime12(row.startTime)} –{' '}
            {formatTime12(row.endTime)}
          </Text>

          <View style={styles.badgeRow}>
            <SMSBadge label={meta.label} variant={meta.variant} size="sm" />
            {row.isRecurring ? (
              <SMSBadge
                label={
                  row.isOngoing
                    ? 'Weekly · Ongoing — no end date set.'
                    : `Weekly until ${formatDateNice(row.recurrenceEndDate)}`
                }
                variant={row.isOngoing ? 'warning' : 'primary'}
                size="sm"
              />
            ) : (
              <SMSBadge label="One-time" variant="neutral" size="sm" />
            )}
          </View>

          {row.note ? (
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              {row.note}
            </Text>
          ) : null}
        </SMSCard>
      );
    },
    [canDelete, canEdit, theme],
  );

  const listHeader = (
    <View style={styles.headerStack}>
      {/* Calendar Header Controls */}
      <SMSCard variant="elevated" style={styles.card}>
        {allowBranchSelect && branches.length > 0 ? (
          <SMSDropdown
            testID="availability-branch-select"
            label="Branch"
            options={branches.map((b) => ({ value: b.id, label: b.name }))}
            value={effectiveBranchId}
            onChange={(val) => {
              setBranchId(val);
              setResourceFilter('all');
            }}
          />
        ) : null}

        <SMSDropdown
          testID="availability-type-filter"
          label="Resource Type"
          options={[
            { value: 'all', label: 'All Resource Types' },
            ...resourceTypes.map((t) => ({ value: t.id, label: t.name })),
          ]}
          value={typeFilter}
          onChange={setTypeFilter}
        />

        <View style={styles.dateControlsRow}>
          <SMSIconButton
            testID="availability-prev-day-btn"
            accessibilityLabel="Previous day"
            variant="outline"
            onPress={() => shiftDay(-1)}
            icon={<ChevronLeft size={16} color={theme.colors.textPrimary} />}
          />
          <View style={styles.flex1}>
            <SMSDatePicker
              testID="availability-date-picker"
              value={parseIsoDate(selectedDate)}
              onChange={(d) => setSelectedDate(toIsoDateString(d))}
            />
          </View>
          <SMSIconButton
            testID="availability-next-day-btn"
            accessibilityLabel="Next day"
            variant="outline"
            onPress={() => shiftDay(1)}
            icon={<ChevronRight size={16} color={theme.colors.textPrimary} />}
          />
          <SMSButton
            title="Today"
            variant="secondary"
            size="sm"
            onPress={() => setSelectedDate(toIsoDateString(new Date()))}
          />
        </View>

        {canCreate ? (
          <SMSButton
            testID="availability-create-block-btn"
            title="Block Resource Time"
            variant="primary"
            leftIcon={<Plus size={15} color={theme.colors.onPrimary} />}
            onPress={() => {
              setEditingBlock(null);
              setBlockPrefill({
                branchId: effectiveBranchId,
                blockDate: selectedDate,
              });
              setModalOpen(true);
            }}
            fullWidth
          />
        ) : null}
      </SMSCard>

      {/* Availability Timeline Grid */}
      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.timelineTitleRow}>
          <Calendar size={16} color={theme.colors.primary} />
          <View style={styles.flex1}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: '700',
              }}
            >
              Availability Timeline — {formatDateNice(selectedDate)}
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              {canCreate
                ? 'Tap a free green slot to block 1 hour, or tap a blocked slot to edit.'
                : 'Read-only resource availability and scheduled block windows.'}
            </Text>
          </View>
        </View>

        {availabilityData?.holidayName ? (
          <View
            testID="availability-holiday-banner"
            style={[
              styles.holidayBanner,
              {
                backgroundColor: theme.colors.warningSoft,
                borderColor: theme.colors.warning,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <AlertTriangle size={15} color={theme.colors.warning} />
            <Text style={{ flex: 1, color: theme.colors.textPrimary, fontSize: 12 }}>
              Branch Holiday:{' '}
              <Text style={{ fontWeight: '700' }}>
                {availabilityData.holidayName}
              </Text>{' '}
              — branch is closed.
            </Text>
          </View>
        ) : null}

        {availabilityQuery.isLoading ? (
          <SMSLoading label="Loading availability grid..." />
        ) : availabilityQuery.isError ? (
          <SMSErrorState
            message="Failed to load availability timeline."
            retryLabel="Retry"
            onRetry={() => void availabilityQuery.refetch()}
          />
        ) : !availabilityData?.resources?.length ? (
          <SMSEmptyState
            title="No resources in this branch"
            description="Add physical resources to this branch to view availability and create blocks."
          />
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View
              testID="availability-timeline-grid"
              style={[
                styles.gridTable,
                { borderColor: theme.colors.border },
              ]}
            >
              <View
                style={[
                  styles.gridRow,
                  styles.gridHeader,
                  {
                    backgroundColor: theme.colors.surface,
                    borderBottomColor: theme.colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.resCol,
                    { borderRightColor: theme.colors.border },
                  ]}
                >
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: 10,
                      fontWeight: '700',
                      textTransform: 'uppercase',
                    }}
                  >
                    Resource
                  </Text>
                </View>
                {hours.map((h) => (
                  <View
                    key={h}
                    style={[
                      styles.hourCol,
                      { borderLeftColor: theme.colors.borderSubtle },
                    ]}
                  >
                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontSize: 10,
                        fontFamily: 'monospace',
                      }}
                    >
                      {formatTime12(`${String(h).padStart(2, '0')}:00`)}
                    </Text>
                  </View>
                ))}
              </View>

              {availabilityData.resources.map((res) => {
                const isUnavailableStatus = res.status !== 'active';
                return (
                  <View
                    key={res.id}
                    style={[
                      styles.gridRow,
                      { borderBottomColor: theme.colors.borderSubtle },
                    ]}
                  >
                    <View
                      style={[
                        styles.resCol,
                        { borderRightColor: theme.colors.border },
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: 12,
                          fontWeight: '700',
                        }}
                      >
                        {res.label}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={{ color: theme.colors.textMuted, fontSize: 10 }}
                      >
                        {res.resourceType?.name}
                        {res.status !== 'active' ? ` • ${res.status}` : ''}
                      </Text>
                    </View>

                    {hours.map((h) => {
                      const cellStart = h * 60;
                      const cellEnd = (h + 1) * 60;
                      const matchingBlock = res.blockedWindows?.find((bw) => {
                        const bStart = timeToMinutes(bw.start);
                        const bEnd = timeToMinutes(bw.end);
                        return cellStart < bEnd && cellEnd > bStart;
                      });

                      if (matchingBlock) {
                        return (
                          <Pressable
                            key={h}
                            testID={`timeline-blocked-${res.id}-${h}`}
                            disabled={!canEdit}
                            onPress={() => {
                              setEditingBlock({
                                id: matchingBlock.id,
                                resourceId: res.id,
                                branchId: effectiveBranchId,
                                blockDate: selectedDate,
                                startTime: matchingBlock.start,
                                endTime: matchingBlock.end,
                                reasonCategory: matchingBlock.reasonCategory,
                                note: matchingBlock.note,
                                isRecurring: Boolean(matchingBlock.isRecurring),
                              });
                              setModalOpen(true);
                            }}
                            style={[
                              styles.hourCol,
                              styles.cellCenter,
                              {
                                backgroundColor: theme.colors.dangerSoft,
                                borderLeftColor: theme.colors.borderSubtle,
                              },
                            ]}
                          >
                            <Text
                              style={{
                                color: theme.colors.danger,
                                fontSize: 9,
                                fontWeight: '700',
                              }}
                            >
                              BLOCKED
                            </Text>
                          </Pressable>
                        );
                      }

                      if (!availabilityData.isOpen || isUnavailableStatus) {
                        return (
                          <View
                            key={h}
                            style={[
                              styles.hourCol,
                              styles.cellCenter,
                              {
                                backgroundColor: theme.colors.warningSoft,
                                borderLeftColor: theme.colors.borderSubtle,
                              },
                            ]}
                          >
                            <Text style={{ color: theme.colors.warning, fontSize: 10 }}>
                              —
                            </Text>
                          </View>
                        );
                      }

                      return (
                        <Pressable
                          key={h}
                          testID={`timeline-free-${res.id}-${h}`}
                          disabled={!canCreate}
                          onPress={() => {
                            setEditingBlock(null);
                            setBlockPrefill({
                              resourceId: res.id,
                              branchId: effectiveBranchId,
                              blockDate: selectedDate,
                              startTime: minutesToTime24(cellStart),
                              endTime: minutesToTime24(
                                Math.min(23 * 60 + 59, cellEnd),
                              ),
                            });
                            setModalOpen(true);
                          }}
                          style={[
                            styles.hourCol,
                            styles.cellCenter,
                            {
                              backgroundColor: theme.colors.successSoft,
                              borderLeftColor: theme.colors.borderSubtle,
                            },
                          ]}
                        >
                          <Text style={{ color: theme.colors.success, fontSize: 9 }}>
                            Free
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                );
              })}
            </View>
          </ScrollView>
        )}
      </SMSCard>

      {/* Blocks Filter Section */}
      <View style={styles.blocksFilterHeader}>
        <View style={styles.recurTitleRow}>
          <Repeat size={14} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: '700',
            }}
          >
            Scheduled Availability Blocks ({totalBlocks})
          </Text>
        </View>

        <SMSSearchInput
          testID="blocks-search-input"
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="Search blocks..."
        />

        <View style={styles.filterRow}>
          <View style={styles.flex1}>
            <SMSDropdown
              testID="blocks-resource-filter"
              options={[
                { value: 'all', label: 'All Resources' },
                ...branchResources.map((r) => ({ value: r.id, label: r.label })),
              ]}
              value={resourceFilter}
              onChange={setResourceFilter}
            />
          </View>
          <View style={styles.flex1}>
            <SMSDropdown
              testID="blocks-reason-filter"
              options={REASON_FILTER_OPTIONS}
              value={reasonFilter}
              onChange={setReasonFilter}
            />
          </View>
          {hasBlockFilters ? (
            <SMSIconButton
              accessibilityLabel="Reset block filters"
              variant="outline"
              onPress={() => {
                setSearchInput('');
                setDebouncedSearch('');
                setResourceFilter('all');
                setReasonFilter('all');
              }}
              icon={<RotateCcw size={16} color={theme.colors.primary} />}
            />
          ) : null}
        </View>
      </View>
    </View>
  );

  return (
    <View testID="resource-availability-tab" style={styles.container}>
      <SMSInfiniteList<ResourceBlockRecord>
        testID="resource-blocks-infinite-list"
        data={blocks}
        totalCount={totalBlocks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => renderBlockCard(item)}
        listHeader={listHeader}
        isLoading={blocksQuery.isLoading}
        isError={blocksQuery.isError}
        error={blocksQuery.error}
        isRefetching={
          blocksQuery.isRefetching && !blocksQuery.isFetchingNextPage
        }
        onRefresh={() => void blocksQuery.refetch()}
        hasNextPage={Boolean(blocksQuery.hasNextPage)}
        isFetchingNextPage={blocksQuery.isFetchingNextPage}
        isFetchNextPageError={blocksQuery.isFetchNextPageError}
        onRetryNextPage={() => void blocksQuery.fetchNextPage()}
        onLoadMore={() => {
          if (blocksQuery.hasNextPage && !blocksQuery.isFetchingNextPage) {
            void blocksQuery.fetchNextPage();
          }
        }}
        emptyTitle="No resource blocks scheduled"
        emptyDescription="Block a time slot above to temporarily hold a station or room."
      />

      <ResourceActionSheet
        visible={Boolean(actionTarget)}
        title={actionTarget?.resource?.label ?? 'Block Actions'}
        subtitle={
          actionTarget ? formatDateNice(actionTarget.blockDate) : undefined
        }
        items={
          actionTarget
            ? [
                ...(canEdit
                  ? [
                      {
                        key: 'edit',
                        label: 'Edit Block',
                        icon: <Edit2 size={17} color={theme.colors.primary} />,
                        onPress: () => {
                          setEditingBlock(actionTarget);
                          setBlockPrefill(null);
                          setModalOpen(true);
                        },
                      },
                    ]
                  : []),
                ...(canDelete
                  ? [
                      {
                        key: 'delete',
                        label: 'Cancel Block',
                        icon: <Trash2 size={17} color={theme.colors.danger} />,
                        danger: true,
                        onPress: () => setCancelCandidate(actionTarget),
                      },
                    ]
                  : []),
              ]
            : []
        }
        onClose={() => setActionTarget(null)}
      />

      <ResourceBlockModal
        visible={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingBlock(null);
          setBlockPrefill(null);
          onClearInitialPrefill?.();
        }}
        onSubmit={handleSaveBlock}
        initialData={editingBlock}
        prefill={blockPrefill}
        resources={branchResources}
        branches={branches}
        currentBranchId={effectiveBranchId}
        allowBranchSelect={allowBranchSelect}
        loading={
          mutations.createResourceBlock.isPending ||
          mutations.bulkCreateResourceBlocks.isPending ||
          mutations.updateResourceBlock.isPending
        }
      />

      <SMSConfirmationDialog
        testID="cancel-resource-block-dialog"
        visible={Boolean(cancelCandidate)}
        destructive
        loading={mutations.cancelResourceBlock.isPending}
        title="Cancel Resource Block"
        message={`Cancel block on "${cancelCandidate?.resource?.label}" for ${formatDateNice(
          cancelCandidate?.blockDate,
        )}? This resource will become bookable again during that window.`}
        confirmLabel="Cancel Block"
        onConfirm={() => void handleConfirmCancel()}
        onCancel={() => setCancelCandidate(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerStack: { gap: 12 },
  card: { gap: 10 },
  flex1: { flex: 1 },
  dateControlsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timelineTitleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  holidayBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderWidth: 1,
  },
  gridTable: { borderWidth: 1, borderRadius: 10, overflow: 'hidden' },
  gridRow: { flexDirection: 'row', borderBottomWidth: 1 },
  gridHeader: { minHeight: 36 },
  resCol: { width: 130, padding: 8, borderRightWidth: 1, justifyContent: 'center' },
  hourCol: { width: 62, minHeight: 44, borderLeftWidth: 1, justifyContent: 'center' },
  cellCenter: { alignItems: 'center', paddingHorizontal: 4 },
  blocksFilterHeader: { gap: 10 },
  recurTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  moreBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
