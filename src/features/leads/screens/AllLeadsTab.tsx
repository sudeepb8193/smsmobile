import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Building2,
  Filter,
  Kanban,
  List as ListIcon,
  Mail,
  MoreVertical,
  Phone,
  Sparkles,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import {
  SMSButton,
  SMSCard,
  SMSCheckbox,
  SMSIconButton,
  SMSSwitch,
} from '@/components/ui';
import {
  SMSDatePicker,
  SMSDropdown,
  SMSSearchInput,
  type SMSDropdownOption,
} from '@/components/forms';
import { SMSInfiniteList } from '@/components/layout';
import {
  DEFAULT_LEAD_PAGE_LIMIT,
  useInfiniteLeadsList,
  useLeadLookups,
  useLeadMutations,
  useLeadsKanban,
} from '../hooks/useLeads';
import type { LeadListQuery, LeadPermissions, LeadRecord } from '../types';
import {
  formatLeadDateTime,
  LEAD_SOURCE_OPTIONS,
  LEAD_STATUS_ORDER,
  getLeadStatusMeta,
} from '../utils/leadConstants';
import {
  LeadAttentionBadges,
  LeadSourceBadge,
  LeadStatusBadge,
  StaffAssigneeAvatar,
} from '../components/LeadBadges';
import { LeadKanbanBoard } from '../components/LeadKanbanBoard';

export interface AllLeadsFilterState {
  status: string;
  leadSource: string;
  branchId: string;
  assignedStaffId: string;
  interestedServiceId: string;
  startDate: Date | null;
  endDate: Date | null;
  needsReassignment: boolean;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

export interface AllLeadsTabProps {
  orgId?: string | null;
  activeBranchId?: string;
  permissions: LeadPermissions;
  initialPreset?: {
    needsReassignment?: boolean;
    status?: string;
  };
  onViewLead: (lead: LeadRecord) => void;
  onOpenActions: (lead: LeadRecord) => void;
  onOpenQuickCapture: () => void;
  onOpenBulkAssign: (leadIds: string[], clearSelection: () => void) => void;
}

const SORT_BY_OPTIONS: SMSDropdownOption<string>[] = [
  { label: 'Newest Created', value: 'createdAt' },
  { label: 'Recently Updated', value: 'updatedAt' },
  { label: 'Status', value: 'status' },
  { label: 'Lead Source', value: 'leadSource' },
  { label: 'Lead Name', value: 'fullName' },
];

const SORT_ORDER_OPTIONS: SMSDropdownOption<'asc' | 'desc'>[] = [
  { label: 'Descending', value: 'desc' },
  { label: 'Ascending', value: 'asc' },
];

export function AllLeadsTab({
  orgId,
  activeBranchId,
  permissions,
  initialPreset,
  onViewLead,
  onOpenActions,
  onOpenQuickCapture,
  onOpenBulkAssign,
}: AllLeadsTabProps) {
  const theme = useSmsTheme();
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filters, setFilters] = useState<AllLeadsFilterState>(() => ({
    status: initialPreset?.status ?? '',
    leadSource: '',
    branchId: activeBranchId ?? '',
    assignedStaffId: '',
    interestedServiceId: '',
    startDate: null,
    endDate: null,
    needsReassignment: Boolean(initialPreset?.needsReassignment),
    sortBy: 'createdAt',
    sortOrder: 'desc',
  }));

  const effectiveBranchFilter = filters.branchId || activeBranchId || '';

  const queryParams = useMemo<LeadListQuery>(
    () => ({
      search: search.trim() || undefined,
      status: filters.status || undefined,
      leadSource: filters.leadSource || undefined,
      branchId: effectiveBranchFilter || undefined,
      assignedStaffId: filters.assignedStaffId || undefined,
      interestedServiceId: filters.interestedServiceId || undefined,
      startDate: filters.startDate
        ? filters.startDate.toISOString().slice(0, 10)
        : undefined,
      endDate: filters.endDate
        ? filters.endDate.toISOString().slice(0, 10)
        : undefined,
      needsReassignment: filters.needsReassignment ? true : undefined,
      sortBy: filters.sortBy as LeadListQuery['sortBy'],
      sortOrder: filters.sortOrder,
      limit: DEFAULT_LEAD_PAGE_LIMIT,
    }),
    [search, filters, effectiveBranchFilter],
  );

  const { branches, services, staff } = useLeadLookups(
    effectiveBranchFilter || undefined,
    orgId,
  );
  const { transitionStatus } = useLeadMutations(orgId);

  const listQuery = useInfiniteLeadsList(queryParams, orgId, {
    enabled: viewMode === 'list',
  });
  const kanbanQuery = useLeadsKanban(queryParams, orgId, {
    enabled: viewMode === 'kanban',
  });

  const items = useMemo(
    () => listQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [listQuery.data],
  );
  const totalCount =
    listQuery.data?.pages?.[0]?.pagination?.totalRecords ??
    listQuery.data?.pages?.[0]?.total;

  const statusOptions = useMemo<SMSDropdownOption<string>[]>(
    () => [
      { label: 'All Statuses', value: '' },
      ...LEAD_STATUS_ORDER.map((s) => ({
        label: getLeadStatusMeta(s).label,
        value: s,
      })),
    ],
    [],
  );

  const sourceOptions = useMemo<SMSDropdownOption<string>[]>(
    () => [{ label: 'All Sources', value: '' }, ...LEAD_SOURCE_OPTIONS],
    [],
  );

  const branchOptions = useMemo<SMSDropdownOption<string>[]>(
    () => [
      { label: 'All Branches', value: '' },
      ...branches.map((b) => ({
        label: b.code ? `${b.name} (${b.code})` : b.name,
        value: b.id,
      })),
    ],
    [branches],
  );

  const assigneeOptions = useMemo<SMSDropdownOption<string>[]>(
    () => [
      { label: 'All Assignees', value: '' },
      { label: 'Unassigned Only', value: 'unassigned' },
      ...staff.map((st) => ({
        label: st.fullName,
        value: st.id,
      })),
    ],
    [staff],
  );

  const serviceOptions = useMemo<SMSDropdownOption<string>[]>(
    () => [
      { label: 'All Services', value: '' },
      ...services.map((s) => ({ label: s.name, value: s.id })),
    ],
    [services],
  );

  const activeFiltersCount = [
    filters.status,
    filters.leadSource,
    filters.branchId && filters.branchId !== activeBranchId
      ? filters.branchId
      : '',
    filters.assignedStaffId,
    filters.interestedServiceId,
    filters.startDate ? '1' : '',
    filters.endDate ? '1' : '',
    filters.needsReassignment ? '1' : '',
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch('');
    setFilters({
      status: '',
      leadSource: '',
      branchId: activeBranchId ?? '',
      assignedStaffId: '',
      interestedServiceId: '',
      startDate: null,
      endDate: null,
      needsReassignment: false,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const selectableItems = items.filter((i) => i.status !== 'converted');
  const allVisibleSelected =
    selectableItems.length > 0 &&
    selectableItems.every((i) => selectedIds.includes(i.id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
      return;
    }
    setSelectedIds(selectableItems.map((i) => i.id));
  };

  return (
    <View style={{ flex: 1 }} testID="lead-all-tab">
      <View
        style={[
          styles.controlsWrap,
          {
            borderBottomColor: theme.colors.borderSubtle,
            backgroundColor: theme.colors.background,
          },
        ]}
      >
        <View style={styles.searchToolbar}>
          <View style={{ flex: 1 }}>
            <SMSSearchInput
              placeholder="Search lead name, phone, email..."
              value={search}
              onChangeText={setSearch}
              onClear={() => setSearch('')}
              testID="lead-all-search"
            />
          </View>
          <SMSIconButton
            icon={
              <Filter
                size={18}
                color={
                  activeFiltersCount > 0
                    ? theme.colors.primary
                    : theme.colors.textSecondary
                }
              />
            }
            accessibilityLabel="Toggle lead filters"
            variant={activeFiltersCount > 0 ? 'default' : 'outline'}
            onPress={() => setFiltersOpen((p) => !p)}
            testID="lead-all-filter-toggle"
          />
          <SMSIconButton
            icon={
              viewMode === 'list' ? (
                <Kanban size={18} color={theme.colors.primary} />
              ) : (
                <ListIcon size={18} color={theme.colors.primary} />
              )
            }
            accessibilityLabel={
              viewMode === 'list'
                ? 'Switch to Kanban pipeline'
                : 'Switch to feed list'
            }
            variant="default"
            onPress={() =>
              setViewMode((prev) => (prev === 'list' ? 'kanban' : 'list'))
            }
            testID="lead-view-mode-toggle"
          />
        </View>

        {filtersOpen ? (
          <SMSCard variant="outlined" style={styles.filterDrawer}>
            <View style={styles.filterGridRow}>
              <View style={{ flex: 1 }}>
                <SMSDropdown
                  label="Status"
                  options={statusOptions}
                  value={filters.status}
                  onChange={(v) => setFilters((p) => ({ ...p, status: v }))}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SMSDropdown
                  label="Source"
                  options={sourceOptions}
                  value={filters.leadSource}
                  onChange={(v) =>
                    setFilters((p) => ({ ...p, leadSource: v }))
                  }
                />
              </View>
            </View>

            {!activeBranchId && branches.length > 1 ? (
              <SMSDropdown
                label="Branch"
                options={branchOptions}
                value={filters.branchId}
                onChange={(v) => setFilters((p) => ({ ...p, branchId: v }))}
                searchable={branchOptions.length > 6}
              />
            ) : null}

            <View style={styles.filterGridRow}>
              <View style={{ flex: 1 }}>
                <SMSDropdown
                  label="Assignee"
                  options={assigneeOptions}
                  value={filters.assignedStaffId}
                  onChange={(v) =>
                    setFilters((p) => ({ ...p, assignedStaffId: v }))
                  }
                  searchable={assigneeOptions.length > 6}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SMSDropdown
                  label="Service"
                  options={serviceOptions}
                  value={filters.interestedServiceId}
                  onChange={(v) =>
                    setFilters((p) => ({ ...p, interestedServiceId: v }))
                  }
                  searchable={serviceOptions.length > 6}
                />
              </View>
            </View>

            <View style={styles.filterGridRow}>
              <View style={{ flex: 1 }}>
                <SMSDatePicker
                  label="From Date"
                  placeholder="Start"
                  value={filters.startDate}
                  onChange={(d) => setFilters((p) => ({ ...p, startDate: d }))}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SMSDatePicker
                  label="To Date"
                  placeholder="End"
                  value={filters.endDate}
                  onChange={(d) => setFilters((p) => ({ ...p, endDate: d }))}
                />
              </View>
            </View>

            <View style={styles.filterGridRow}>
              <View style={{ flex: 1 }}>
                <SMSDropdown
                  label="Sort By"
                  options={SORT_BY_OPTIONS}
                  value={filters.sortBy}
                  onChange={(v) => setFilters((p) => ({ ...p, sortBy: v }))}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SMSDropdown
                  label="Order"
                  options={SORT_ORDER_OPTIONS}
                  value={filters.sortOrder}
                  onChange={(v) => setFilters((p) => ({ ...p, sortOrder: v }))}
                />
              </View>
            </View>

            <SMSSwitch
              label="Needs Reassignment Only"
              value={filters.needsReassignment}
              onValueChange={(v) =>
                setFilters((p) => ({ ...p, needsReassignment: v }))
              }
            />

            {activeFiltersCount > 0 || search ? (
              <SMSButton
                title="Clear All Filters"
                variant="outline"
                size="sm"
                onPress={clearFilters}
              />
            ) : null}
          </SMSCard>
        ) : null}

        {viewMode === 'list' && permissions.canBulkAssign ? (
          <View style={styles.bulkBar}>
            {selectedIds.length > 0 ? (
              <View
                style={[
                  styles.bulkSelectedBar,
                  {
                    backgroundColor: theme.colors.primarySoft,
                    borderColor: theme.colors.primaryBorder,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <Text
                  style={{
                    color: theme.colors.primary,
                    fontWeight: '700',
                    fontSize: 13,
                    flex: 1,
                  }}
                >
                  {selectedIds.length} lead(s) selected
                </Text>
                <SMSButton
                  title="Bulk Reassign"
                  size="sm"
                  onPress={() =>
                    onOpenBulkAssign(selectedIds, () => setSelectedIds([]))
                  }
                  leftIcon={<Users size={14} color="#FFFFFF" />}
                  testID="lead-bulk-assign-trigger"
                />
                <SMSButton
                  title="Clear"
                  size="sm"
                  variant="ghost"
                  onPress={() => setSelectedIds([])}
                />
              </View>
            ) : selectableItems.length > 0 ? (
              <SMSCheckbox
                label={`Select all visible (${selectableItems.length}) for bulk reassign`}
                checked={allVisibleSelected}
                onChange={toggleSelectAllVisible}
              />
            ) : null}
          </View>
        ) : null}
      </View>

      {viewMode === 'kanban' ? (
        <View style={{ flex: 1, paddingTop: 10 }}>
          <LeadKanbanBoard
            kanban={kanbanQuery.data}
            isLoading={kanbanQuery.isLoading}
            isError={kanbanQuery.isError}
            error={kanbanQuery.error}
            onRetry={() => void kanbanQuery.refetch()}
            permissions={permissions}
            onViewLead={onViewLead}
            onOpenActions={onOpenActions}
            onMoveStage={(lead, toStatus) => {
              void transitionStatus.mutateAsync({ id: lead.id, toStatus });
            }}
          />
        </View>
      ) : (
        <SMSInfiniteList<LeadRecord>
          data={items}
          keyExtractor={(item) => item.id}
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          error={listQuery.error}
          isRefetching={listQuery.isRefetching}
          isFetchingNextPage={listQuery.isFetchingNextPage}
          isFetchNextPageError={listQuery.isFetchNextPageError}
          hasNextPage={Boolean(listQuery.hasNextPage)}
          totalCount={totalCount}
          onLoadMore={() => {
            if (listQuery.hasNextPage && !listQuery.isFetchingNextPage) {
              void listQuery.fetchNextPage();
            }
          }}
          onRefresh={() => void listQuery.refetch()}
          onRetryNextPage={() => void listQuery.fetchNextPage()}
          emptyTitle="No leads match these criteria"
          emptyDescription="Capture a new walk-in, phone, or WhatsApp inquiry, or adjust your filters."
          emptyActionLabel={permissions.canCreate ? 'Quick-Capture Lead' : undefined}
          onEmptyAction={permissions.canCreate ? onOpenQuickCapture : undefined}
          renderItem={({ item: lead }) => {
            const isSelected = selectedIds.includes(lead.id);
            const canSelectRow =
              permissions.canBulkAssign && lead.status !== 'converted';

            return (
              <SMSCard
                variant="elevated"
                onPress={() => onViewLead(lead)}
                style={styles.leadCard}
                testID={`lead-card-${lead.id}`}
              >
                <View style={styles.cardHeaderRow}>
                  {canSelectRow ? (
                    <SMSCheckbox
                      checked={isSelected}
                      onChange={() => toggleSelectId(lead.id)}
                      testID={`lead-select-${lead.id}`}
                    />
                  ) : null}
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={styles.nameBadgeRow}>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: theme.colors.textPrimary,
                          fontWeight: '700',
                          fontSize: 15,
                          flexShrink: 1,
                        }}
                      >
                        {lead.fullName}
                      </Text>
                      <LeadStatusBadge status={lead.status} />
                    </View>
                    <View style={styles.metaRow}>
                      <LeadSourceBadge
                        source={lead.leadSource}
                        detail={lead.sourceDetail}
                      />
                    </View>
                  </View>
                  <SMSIconButton
                    icon={
                      <MoreVertical
                        size={18}
                        color={theme.colors.textSecondary}
                      />
                    }
                    accessibilityLabel={`Actions for ${lead.fullName}`}
                    variant="ghost"
                    size="sm"
                    onPress={() => onOpenActions(lead)}
                    testID={`lead-actions-btn-${lead.id}`}
                  />
                </View>

                <LeadAttentionBadges lead={lead} />

                <View style={styles.detailsRow}>
                  {lead.phoneNumber ? (
                    <View style={styles.detailChip}>
                      <Phone size={12} color={theme.colors.textMuted} />
                      <Text
                        style={{
                          color: theme.colors.textSecondary,
                          fontSize: 12,
                        }}
                      >
                        {lead.phoneCountryCode ? `${lead.phoneCountryCode} ` : ''}
                        {lead.phoneNumber}
                      </Text>
                    </View>
                  ) : null}
                  {lead.email ? (
                    <View style={styles.detailChip}>
                      <Mail size={12} color={theme.colors.textMuted} />
                      <Text
                        numberOfLines={1}
                        style={{
                          color: theme.colors.textSecondary,
                          fontSize: 12,
                        }}
                      >
                        {lead.email}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.detailsRow}>
                  {lead.interestedService?.name ? (
                    <View style={styles.detailChip}>
                      <Sparkles size={12} color={theme.colors.primary} />
                      <Text
                        style={{
                          color: theme.colors.primary,
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        {lead.interestedService.name}
                      </Text>
                    </View>
                  ) : null}
                  {lead.branch?.name ? (
                    <View style={styles.detailChip}>
                      <Building2 size={12} color={theme.colors.textMuted} />
                      <Text
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: 12,
                        }}
                      >
                        {lead.branch.name}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View
                  style={[
                    styles.cardFooter,
                    { borderTopColor: theme.colors.borderSubtle },
                  ]}
                >
                  <StaffAssigneeAvatar
                    staff={lead.activeAssignment?.staff}
                    isCrossBranch={lead.activeAssignment?.isCrossBranch}
                  />
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {lead.nextFollowUpAt
                      ? `Next: ${formatLeadDateTime(lead.nextFollowUpAt)}`
                      : formatLeadDateTime(lead.createdAt)}
                  </Text>
                </View>
              </SMSCard>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  controlsWrap: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 10,
    borderBottomWidth: 1,
  },
  searchToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterDrawer: {
    padding: 12,
    gap: 10,
  },
  filterGridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  bulkBar: {
    paddingTop: 2,
  },
  bulkSelectedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  leadCard: {
    gap: 8,
    padding: 14,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  detailChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardFooter: {
    borderTopWidth: 1,
    paddingTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
