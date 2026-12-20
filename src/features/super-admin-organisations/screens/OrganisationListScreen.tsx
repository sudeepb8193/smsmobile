import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Building2,
  Globe,
  PauseCircle,
  Plus,
  Power,
  RotateCcw,
  Store,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useNetworkStatus, usePermission, useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import {
  AppHeader,
  SelectField,
  SMSAvatar,
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSInfiniteList,
  SMSScreen,
  SMSSearchInput,
  SMSSwitch,
} from '@/components';
import {
  useDeleteOrganisationMutation,
  useInfiniteSuperAdminOrganisationsQuery,
  useMarketplaceSettingQuery,
  useToggleMarketplaceMutation,
  useUpdateOrganisationStatusMutation,
} from '../api/superAdminOrganisation.queries';
import { MarketplaceToggleModal } from '../components/MarketplaceToggleModal';
import {
  DeleteOrganisationModal,
  StatusChangeModal,
} from '../components/OrganisationStatusModals';
import type {
  SuperAdminOrganisationItem,
  SuperAdminOrganisationListFilters,
} from '../types';

type OrganisationInfiniteFilters = Omit<SuperAdminOrganisationListFilters, 'page'>;

const INITIAL_FILTERS: OrganisationInfiniteFilters = {
  search: '',
  status: 'all',
  plan: 'all',
  operatingMode: 'all',
  limit: 10,
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

const STATUS_FILTER_OPTIONS = [
  { label: 'All Statuses', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
  { label: 'Suspended', value: 'suspended' },
  { label: 'Onboarding', value: 'onboarding' },
] as const;

const MODE_FILTER_OPTIONS = [
  { label: 'All Operating Modes', value: 'all' },
  { label: 'Individual Website', value: 'INDIVIDUAL_WEBSITE' },
  { label: 'Central Marketplace', value: 'CENTRAL_MARKETPLACE' },
] as const;

const PLAN_FILTER_OPTIONS = [
  { label: 'All Plans', value: 'all' },
  { label: 'Basic Plan', value: 'Basic' },
  { label: 'Pro Plan', value: 'Pro' },
  { label: 'Enterprise Plan', value: 'Enterprise' },
  { label: 'Custom Plan', value: 'Custom' },
] as const;

export function OrganisationListScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { isOffline } = useNetworkStatus();
  const { showToast } = useToast();
  const { can } = usePermission();

  const canCreateOrg = can('organizations.create');
  const canEditOrg = can('organizations.edit');
  const canDeleteOrg = can('organizations.delete');

  const [filters, setFilters] = useState<OrganisationInfiniteFilters>(INITIAL_FILTERS);
  const [marketplaceModalOpen, setMarketplaceModalOpen] = useState(false);
  const [marketplaceTarget, setMarketplaceTarget] = useState(false);
  const [statusModalOrg, setStatusModalOrg] = useState<SuperAdminOrganisationItem | null>(null);
  const [statusTarget, setStatusTarget] = useState<'active' | 'inactive' | 'suspended' | null>(
    null,
  );
  const [deleteTargetOrg, setDeleteTargetOrg] = useState<SuperAdminOrganisationItem | null>(null);

  const listQuery = useInfiniteSuperAdminOrganisationsQuery(filters, true);
  const marketplaceQuery = useMarketplaceSettingQuery(true);
  const toggleMarketplaceMutation = useToggleMarketplaceMutation();
  const updateStatusMutation = useUpdateOrganisationStatusMutation();
  const deleteMutation = useDeleteOrganisationMutation();

  const organisations = listQuery.items;
  const marketplaceEnabled = Boolean(marketplaceQuery.data?.marketplaceEnabled);

  const updateFilter = (key: keyof OrganisationInfiniteFilters, value: string | number) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleConfirmMarketplace = async (enabled: boolean, reason: string) => {
    try {
      const res = await toggleMarketplaceMutation.mutateAsync({ enabled, reason });
      setMarketplaceModalOpen(false);
      showToast({
        variant: 'success',
        title: 'Marketplace Updated',
        message:
          res.message ||
          `Central Marketplace ${enabled ? 'enabled' : 'disabled'} successfully.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      showToast({ variant: 'error', title: 'Update Failed', message: normalized.message });
    }
  };

  const handleConfirmStatus = async (nextStatus: 'active' | 'inactive' | 'suspended') => {
    if (!statusModalOrg) return;
    try {
      const res = await updateStatusMutation.mutateAsync({
        organisationId: statusModalOrg.id,
        status: nextStatus,
      });
      setStatusModalOrg(null);
      setStatusTarget(null);
      showToast({
        variant: 'success',
        title: 'Status Updated',
        message: res.message || `Organisation updated to ${nextStatus}.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      showToast({ variant: 'error', title: 'Status Change Failed', message: normalized.message });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetOrg) return;
    try {
      await deleteMutation.mutateAsync(deleteTargetOrg.id);
      setDeleteTargetOrg(null);
      showToast({
        variant: 'success',
        title: 'Organisation Deleted',
        message: 'Tenant organisation removed.',
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      showToast({ variant: 'error', title: 'Delete Failed', message: normalized.message });
    }
  };

  const renderOrganisationCard = useCallback(
    ({ item: org }: { item: SuperAdminOrganisationItem }) => {
      const owner = org.users?.[0];
      const branchesCount = org._count?.branches ?? org.branches?.length ?? 0;
      const usersCount = org._count?.users ?? org.users?.length ?? 0;

      return (
        <SMSCard
          testID={`organisation-card-${org.code}`}
          variant="elevated"
          onPress={() => router.push(`/(staff)/organisations/${org.id}` as never)}
        >
          <View style={styles.orgTopRow}>
            <SMSAvatar name={org.name} size="md" goldRing />
            <View style={styles.orgTitleBlock}>
              <View style={styles.orgNameRow}>
                <Text
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.base,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {org.name}
                </Text>
                <SMSBadge
                  label={org.status}
                  variant={
                    org.status === 'active'
                      ? 'success'
                      : org.status === 'suspended'
                        ? 'warning'
                        : org.status === 'onboarding'
                          ? 'info'
                          : 'danger'
                  }
                  size="sm"
                />
              </View>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12, marginTop: 2 }}>
                Code: {org.code} • {org.businessType.replace('_', ' ')}
              </Text>
            </View>
          </View>

          <View style={styles.badgesRow}>
            <SMSBadge
              label={
                org.operatingMode === 'CENTRAL_MARKETPLACE'
                  ? 'Central Marketplace'
                  : 'Individual Website'
              }
              variant={org.operatingMode === 'CENTRAL_MARKETPLACE' ? 'primary' : 'neutral'}
              size="sm"
            />
            <SMSBadge
              label={org.subscription?.planName ?? 'Basic'}
              variant="gold"
              size="sm"
            />
            <SMSBadge
              label={`${branchesCount} Branches • ${usersCount} Users`}
              variant="neutral"
              size="sm"
            />
          </View>

          {owner ? (
            <Text
              numberOfLines={1}
              style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 8 }}
            >
              Owner: {owner.displayName} ({owner.email})
            </Text>
          ) : null}

          <View style={styles.cardActionsRow}>
            <SMSButton
              title="Open"
              size="sm"
              variant="secondary"
              leftIcon={<Building2 size={14} color={theme.colors.primary} />}
              onPress={() => router.push(`/(staff)/organisations/${org.id}` as never)}
            />
            {canEditOrg ? (
              <>
                {org.status === 'active' ? (
                  <SMSButton
                    title="Suspend"
                    size="sm"
                    variant="outline"
                    leftIcon={<PauseCircle size={14} color={theme.colors.warning} />}
                    onPress={() => {
                      setStatusModalOrg(org);
                      setStatusTarget('suspended');
                    }}
                  />
                ) : (
                  <SMSButton
                    title="Activate"
                    size="sm"
                    variant="outline"
                    leftIcon={<Power size={14} color={theme.colors.success} />}
                    onPress={() => {
                      setStatusModalOrg(org);
                      setStatusTarget('active');
                    }}
                  />
                )}
                <SMSButton
                  title="Setup"
                  size="sm"
                  variant="ghost"
                  leftIcon={<Globe size={14} color={theme.colors.primary} />}
                  onPress={() =>
                    router.push(
                      `/(onboarding)/business?mode=edit&organizationId=${org.id}` as never,
                    )
                  }
                />
              </>
            ) : null}
            {canDeleteOrg ? (
              <SMSButton
                title="Delete"
                size="sm"
                variant="ghost"
                leftIcon={<Trash2 size={14} color={theme.colors.danger} />}
                onPress={() => setDeleteTargetOrg(org)}
              />
            ) : null}
          </View>
        </SMSCard>
      );
    },
    [canDeleteOrg, canEditOrg, router, theme.colors, theme.typography.fontSizes.base, theme.typography.fontWeights.bold],
  );

  const listHeader = (
    <View style={styles.headerSections}>
      {/* Global Central Marketplace Availability Banner (Web Parity) */}
      <SMSCard variant="elevated">
        <View style={styles.marketplaceTop}>
          <View style={styles.marketplaceInfo}>
            <View style={styles.marketplaceTitleRow}>
              <Store size={17} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Central Marketplace Availability
              </Text>
            </View>
            <SMSBadge
              label={
                marketplaceQuery.isLoading
                  ? 'Loading...'
                  : marketplaceEnabled
                    ? 'Marketplace Active'
                    : 'Marketplace Disabled'
              }
              variant={marketplaceEnabled ? 'success' : 'danger'}
              size="sm"
              showDot
            />
          </View>

          <SMSSwitch
            testID="marketplace-global-switch"
            value={marketplaceEnabled}
            disabled={marketplaceQuery.isLoading || toggleMarketplaceMutation.isPending}
            onValueChange={(nextVal) => {
              setMarketplaceTarget(nextVal);
              setMarketplaceModalOpen(true);
            }}
          />
        </View>
        <Text
          style={{
            marginTop: 8,
            color: theme.colors.textMuted,
            fontSize: 12,
            lineHeight: 17,
          }}
        >
          Controls public discovery across Central Marketplace salons. Individual salon website
          portals remain unaffected.
        </Text>
      </SMSCard>

      {/* Search & Filters */}
      <SMSCard variant="outlined">
        <View style={styles.filtersStack}>
          <SMSSearchInput
            testID="org-search-input"
            placeholder="Search name, code, owner, email..."
            value={filters.search}
            onChangeText={(txt) => updateFilter('search', txt)}
            onClear={() => updateFilter('search', '')}
          />

          <View style={styles.filterRow}>
            <View style={styles.filterCol}>
              <SelectField
                label="Status"
                options={STATUS_FILTER_OPTIONS}
                value={filters.status}
                onChange={(val) => updateFilter('status', val)}
              />
            </View>
            <View style={styles.filterCol}>
              <SelectField
                label="Plan"
                options={PLAN_FILTER_OPTIONS}
                value={filters.plan}
                onChange={(val) => updateFilter('plan', val)}
              />
            </View>
          </View>

          <View style={styles.filterBottomRow}>
            <View style={styles.modeFilterWrap}>
              <SelectField
                label="Operating Mode"
                options={MODE_FILTER_OPTIONS}
                value={filters.operatingMode}
                onChange={(val) => updateFilter('operatingMode', val)}
              />
            </View>
            <SMSButton
              title="Reset"
              variant="outline"
              size="md"
              leftIcon={<RotateCcw size={14} color={theme.colors.primary} />}
              onPress={() => setFilters(INITIAL_FILTERS)}
            />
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
          title="Organisations & Setup"
          subtitle="Super Admin • SaaS Platform Control"
          onBackPress={() => router.back()}
          rightAction={
            canCreateOrg ? (
              <SMSButton
                testID="create-organisation-button"
                title="New"
                variant="secondary"
                size="sm"
                leftIcon={<Plus size={15} color={theme.colors.primary} />}
                onPress={() => router.push('/(staff)/organisations/create' as never)}
              />
            ) : undefined
          }
        />
      }
    >
      <SMSInfiniteList
        testID="organisations-list"
        data={organisations}
        renderItem={renderOrganisationCard}
        keyExtractor={(org) => org.id}
        isLoading={listQuery.isLoading}
        isError={listQuery.isError}
        error={listQuery.error}
        isRefetching={listQuery.isRefetching}
        isFetchingNextPage={listQuery.isFetchingNextPage}
        isFetchNextPageError={listQuery.isFetchNextPageError}
        hasNextPage={listQuery.hasNextPage}
        totalCount={listQuery.total}
        onLoadMore={listQuery.loadMore}
        onRefresh={() => {
          listQuery.refresh();
          void marketplaceQuery.refetch();
        }}
        onRetryNextPage={listQuery.retryNextPage}
        listHeader={listHeader}
        emptyTitle="No Organisations Found"
        emptyDescription="No salon tenants match your current search or filters."
        emptyActionLabel={canCreateOrg ? 'Create Organisation' : 'Reset Filters'}
        onEmptyAction={() => {
          if (canCreateOrg) {
            router.push('/(staff)/organisations/create' as never);
          } else {
            setFilters(INITIAL_FILTERS);
          }
        }}
        errorTitle="Could Not Load Organisations"
      />

      <MarketplaceToggleModal
        visible={marketplaceModalOpen}
        targetEnabled={marketplaceTarget}
        loading={toggleMarketplaceMutation.isPending}
        onCancel={() => setMarketplaceModalOpen(false)}
        onConfirm={(enabled, reason) => {
          void handleConfirmMarketplace(enabled, reason);
        }}
      />

      <StatusChangeModal
        visible={Boolean(statusModalOrg && statusTarget)}
        organisation={statusModalOrg}
        targetStatus={statusTarget}
        loading={updateStatusMutation.isPending}
        onCancel={() => {
          setStatusModalOrg(null);
          setStatusTarget(null);
        }}
        onConfirm={(next) => {
          void handleConfirmStatus(next);
        }}
      />

      <DeleteOrganisationModal
        visible={Boolean(deleteTargetOrg)}
        organisation={deleteTargetOrg}
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTargetOrg(null)}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
      />
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  headerSections: {
    gap: 14,
  },
  marketplaceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  marketplaceInfo: {
    flex: 1,
    gap: 6,
  },
  marketplaceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filtersStack: {
    gap: 10,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 10,
  },
  filterCol: {
    flex: 1,
  },
  filterBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  modeFilterWrap: {
    flex: 1,
  },
  orgTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  orgTitleBlock: {
    flex: 1,
  },
  orgNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  cardActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
});
