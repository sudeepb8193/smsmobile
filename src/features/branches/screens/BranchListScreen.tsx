import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, Plus, RotateCcw } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, useNetworkStatus } from '@/hooks';
import {
  AppHeader,
  SelectField,
  SMSButton,
  SMSCard,
  SMSInfiniteList,
  SMSScreen,
  SMSSearchInput,
} from '@/components';
import { BranchCard } from '../components/BranchCard';
import { BranchDeleteModal } from '../components/BranchDeleteModal';
import { CopySettingsModal } from '../components/CopySettingsModal';
import { useBranchList } from '../hooks/useBranchManagement';
import type { BranchItem, BranchStatusValue, BranchTypeValue } from '../types';

const STATUS_OPTIONS = [
  { label: 'All Statuses', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Draft', value: 'draft' },
  { label: 'Temporarily Closed', value: 'temporarily_closed' },
  { label: 'Permanently Closed', value: 'permanently_closed' },
] as const;

const TYPE_OPTIONS = [
  { label: 'All Types', value: 'all' },
  { label: 'Flagship', value: 'flagship' },
  { label: 'Standard', value: 'standard' },
  { label: 'Kiosk', value: 'kiosk' },
] as const;

const SORT_OPTIONS = [
  { label: 'Newest Created', value: 'createdAt:desc' },
  { label: 'Name A-Z', value: 'name:asc' },
  { label: 'Code A-Z', value: 'code:asc' },
  { label: 'Launch Date', value: 'launchedAt:desc' },
] as const;

export function BranchListScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { isOffline } = useNetworkStatus();
  const { organisations, selectedOrganization, setSelectedOrganization } = useBranch();

  const {
    branchesData,
    totalCount,
    loading,
    isRefetching,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    isError,
    error,
    loadMore,
    retryNextPage,
    handleRefresh,

    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    typeFilter,
    setTypeFilter,
    sortBy,
    sortOrder,
    handleSortChange,
    handleResetFilters,

    isSuperAdmin,
    effectiveOrgId,
    canCreateBranch,
    canEditItem,
    canDeleteItem,
    currentBranch,
    handleSetActiveBranch,

    deleteModalBranch,
    setDeleteModalBranch,
    copyModalBranch,
    setCopyModalBranch,

    navigateToCreate,
    navigateToDetails,
    navigateToEdit,
  } = useBranchList();

  const renderBranchCard = useCallback(
    ({ item: branch }: { item: BranchItem }) => (
      <BranchCard
        branch={branch}
        isCurrentActive={currentBranch?.id === branch.id}
        canEdit={canEditItem(branch.id)}
        canDelete={canDeleteItem(branch.id)}
        onPressDetails={(b) => navigateToDetails(b.id)}
        onPressEdit={(b) => navigateToEdit(b.id)}
        onPressSetActive={handleSetActiveBranch}
        onOpenCopyModal={setCopyModalBranch}
        onOpenDeleteModal={setDeleteModalBranch}
      />
    ),
    [
      canDeleteItem,
      canEditItem,
      currentBranch?.id,
      handleSetActiveBranch,
      navigateToDetails,
      navigateToEdit,
      setCopyModalBranch,
      setDeleteModalBranch,
    ],
  );

  const hasActiveFilters =
    Boolean(search.trim()) || statusFilter !== 'all' || typeFilter !== 'all';

  const listHeader = (
    <View style={styles.headerSections}>
      {isSuperAdmin ? (
        <SMSCard variant="accent">
          <SelectField
            testID="branch-list-org-select"
            label="Organization Scope (Super Admin)"
            searchable
            placeholder="Choose an organization to manage branches..."
            options={organisations.map((o) => ({
              label: o.name,
              value: o.id,
              description: o.slug,
            }))}
            value={selectedOrganization?.id ?? null}
            onChange={(orgId) => {
              const found = organisations.find((o) => o.id === orgId) ?? null;
              void setSelectedOrganization(found);
            }}
          />
          {!effectiveOrgId ? (
            <View style={styles.hintRow}>
              <Building2 size={15} color={theme.colors.warning} />
              <Text style={{ flex: 1, color: theme.colors.warning, fontSize: 12 }}>
                Select an organization above to load its branch locations.
              </Text>
            </View>
          ) : null}
        </SMSCard>
      ) : null}

      <SMSCard variant="outlined">
        <View style={styles.filtersStack}>
          <SMSSearchInput
            testID="branch-search-input"
            placeholder="Search branches by name or code (e.g. BLR-01)..."
            value={search}
            onChangeText={setSearch}
            onClear={() => setSearch('')}
          />

          <View style={styles.filterRow}>
            <View style={styles.col}>
              <SelectField
                testID="branch-status-filter"
                label="Status"
                options={STATUS_OPTIONS}
                value={statusFilter}
                onChange={(val) => setStatusFilter(val as BranchStatusValue | 'all')}
              />
            </View>
            <View style={styles.col}>
              <SelectField
                testID="branch-type-filter"
                label="Type"
                options={TYPE_OPTIONS}
                value={typeFilter}
                onChange={(val) => setTypeFilter(val as BranchTypeValue | 'all')}
              />
            </View>
          </View>

          <SelectField
            testID="branch-sort-select"
            label="Sort By"
            options={SORT_OPTIONS}
            value={`${sortBy}:${sortOrder}`}
            onChange={handleSortChange}
          />

          <View style={[styles.summaryBar, { borderTopColor: theme.colors.borderSubtle }]}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Showing <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>{branchesData.length}</Text> of{' '}
              <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>{totalCount}</Text> locations
            </Text>
            {hasActiveFilters ? (
              <SMSButton
                testID="branch-reset-filters-button"
                title="Reset"
                size="sm"
                variant="ghost"
                leftIcon={<RotateCcw size={13} color={theme.colors.primary} />}
                onPress={handleResetFilters}
              />
            ) : null}
          </View>
        </View>
      </SMSCard>
    </View>
  );

  return (
    <SMSScreen
      scrollable={false}
      padded={false}
      safeTop={false}
      safeBottom={false}
      isOffline={isOffline}
      header={
        <AppHeader
          title="Branch Management"
          subtitle={selectedOrganization?.name ?? 'Salon Chain Locations'}
          onBackPress={() => router.back()}
          rightAction={
            canCreateBranch ? (
              <SMSButton
                testID="create-branch-button"
                title="New"
                variant="secondary"
                size="sm"
                leftIcon={<Plus size={15} color={theme.colors.primary} />}
                onPress={navigateToCreate}
              />
            ) : undefined
          }
        />
      }
    >
      <SMSInfiniteList
        testID="branches-list"
        data={branchesData}
        renderItem={renderBranchCard}
        keyExtractor={(b) => b.id}
        isLoading={loading}
        isError={isError}
        error={error}
        isRefetching={isRefetching}
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        hasNextPage={hasNextPage}
        totalCount={totalCount}
        onLoadMore={loadMore}
        onRefresh={handleRefresh}
        onRetryNextPage={retryNextPage}
        listHeader={listHeader}
        emptyTitle={
          hasActiveFilters ? 'No matching branches found' : 'No branches created yet'
        }
        emptyDescription={
          hasActiveFilters
            ? 'No branch matches your active filter criteria. Try resetting filters.'
            : 'Add your first flagship or standard salon location to begin managing operations.'
        }
        emptyActionLabel={
          hasActiveFilters
            ? 'Reset Filters'
            : canCreateBranch
              ? 'Create First Branch'
              : undefined
        }
        onEmptyAction={
          hasActiveFilters
            ? handleResetFilters
            : canCreateBranch
              ? navigateToCreate
              : undefined
        }
        errorTitle="Could Not Load Branches"
      />

      <BranchDeleteModal
        visible={Boolean(deleteModalBranch)}
        branch={deleteModalBranch}
        onClose={() => setDeleteModalBranch(null)}
        onSuccess={handleRefresh}
      />

      <CopySettingsModal
        visible={Boolean(copyModalBranch)}
        targetBranch={copyModalBranch}
        onClose={() => setCopyModalBranch(null)}
        onSuccess={handleRefresh}
      />
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  headerSections: { gap: 12 },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  filtersStack: { gap: 10 },
  filterRow: { flexDirection: 'row', gap: 10 },
  col: { flex: 1 },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
