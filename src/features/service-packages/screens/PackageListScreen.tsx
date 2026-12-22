import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Building2,
  Calendar,
  Eye,
  Layers,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { useResolvedImageSource } from '@/lib/media/mediaService';
import { AppHeader, SMSInfiniteList, SMSScreen } from '@/components/layout';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
  SMSSwitch,
} from '@/components/ui';
import { ExcludeSuperAdminPackageGate } from '../components/ExcludeSuperAdminPackageGate';
import {
  DEFAULT_PACKAGE_PAGE_LIMIT,
  useExpiringCountQuery,
  useInfiniteServicePackagesQuery,
  useServicePackageMutations,
} from '../hooks/useServicePackages';
import { PackageSavingsBadge } from '../components/PackageSavingsBadge';
import { PackageActionSheet } from '../components/PackageActionSheet';
import { PackageEditModal } from '../components/PackageEditModal';
import { SellPackageModal } from '../components/SellPackageModal';
import type {
  PackageStatus,
  PackageUsageLimitType,
  ServicePackageRecord,
} from '../types';
import {
  formatCurrency,
  formatDurationMinutes,
} from '../utils/packageValidation';

function PackageBannerThumbnail({
  uri,
  name,
}: {
  uri?: string | null;
  name: string;
}) {
  const theme = useSmsTheme();
  const source = useResolvedImageSource(uri ?? '');

  if (uri && source) {
    return (
      <Image
        source={source}
        accessibilityLabel={name}
        contentFit="cover"
        style={StyleSheet.absoluteFill}
      />
    );
  }

  return (
    <View style={styles.placeholderWrap}>
      <Package size={30} color={theme.colors.primary} />
    </View>
  );
}

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'active', label: 'Active Only' },
  { value: 'inactive', label: 'Inactive Only' },
] as const;

const USAGE_FILTER_OPTIONS = [
  { value: '', label: 'All Usage Modes' },
  { value: 'fixed_count', label: 'Fixed Sessions' },
  { value: 'unlimited_within_validity', label: 'Unlimited Validity' },
] as const;

export function PackageListScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { can } = usePermission();
  const { selectedBranch, branches } = useBranch();
  const activeBranch = selectedBranch ?? branches[0] ?? null;
  const effectiveBranchId = activeBranch?.id ?? '';

  const canCreate = can('service_packages.create');
  const canEdit = can('service_packages.edit');
  const canDelete = can('service_packages.delete');
  const canSell = can('service_packages.sell');
  const canViewPurchases = can('service_packages.purchase_history');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PackageStatus | ''>('');
  const [usageFilter, setUsageFilter] = useState<PackageUsageLimitType | ''>('');

  const [editTargetId, setEditTargetId] = useState<string | null>(null);
  const [sellTarget, setSellTarget] = useState<ServicePackageRecord | null>(null);
  const [actionTarget, setActionTarget] = useState<ServicePackageRecord | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<ServicePackageRecord | null>(
    null,
  );
  const [pendingStatusIds, setPendingStatusIds] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const packagesQuery = useInfiniteServicePackagesQuery({
    limit: DEFAULT_PACKAGE_PAGE_LIMIT,
    search: debouncedSearch,
    status: statusFilter,
    usageLimitType: usageFilter,
    branchId: effectiveBranchId || undefined,
  });

  const expiringQuery = useExpiringCountQuery(
    { days: 7, branchId: effectiveBranchId || undefined },
    { enabled: canViewPurchases },
  );

  const mutations = useServicePackageMutations();

  const packages = useMemo(
    () => packagesQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [packagesQuery.data?.pages],
  );
  const totalCount =
    packagesQuery.data?.pages?.[0]?.total ?? packages.length;
  const expiringCount = expiringQuery.data?.total ?? 0;

  const hasFilters = Boolean(searchInput || statusFilter || usageFilter);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('');
    setUsageFilter('');
  };

  const handleToggleStatus = useCallback(
    async (pkg: ServicePackageRecord, nextActive: boolean) => {
      if (pendingStatusIds[pkg.id]) return;
      setPendingStatusIds((prev) => ({ ...prev, [pkg.id]: true }));
      try {
        await mutations.updatePackageStatus.mutateAsync({
          id: pkg.id,
          status: nextActive ? 'active' : 'inactive',
        });
      } catch {
        // Error toast handled in mutation
      } finally {
        setPendingStatusIds((prev) => {
          const copy = { ...prev };
          delete copy[pkg.id];
          return copy;
        });
      }
    },
    [mutations.updatePackageStatus, pendingStatusIds],
  );

  const buildActionItems = (pkg: ServicePackageRecord) => {
    const list = [
      {
        key: 'view',
        label: 'View Details',
        icon: <Eye size={18} color={theme.colors.primary} />,
        onPress: () =>
          router.push(`/(staff)/service-packages/${pkg.id}` as never),
      },
      ...(canEdit
        ? [
            {
              key: 'edit',
              label: 'Edit Package',
              icon: <Pencil size={18} color={theme.colors.primary} />,
              onPress: () => setEditTargetId(pkg.id),
            },
          ]
        : []),
      ...(canSell && pkg.status === 'active'
        ? [
            {
              key: 'sell',
              label: 'Sell Package',
              icon: <ShoppingBag size={18} color={theme.colors.success} />,
              onPress: () => setSellTarget(pkg),
            },
          ]
        : []),
      ...(canEdit
        ? [
            {
              key: 'toggle-status',
              label: pkg.status === 'active' ? 'Deactivate' : 'Activate',
              icon: <RefreshCw size={18} color={theme.colors.warning} />,
              onPress: () =>
                void handleToggleStatus(pkg, pkg.status !== 'active'),
            },
          ]
        : []),
      ...(canDelete
        ? [
            {
              key: 'delete',
              label: 'Delete Package',
              icon: <Trash2 size={18} color={theme.colors.danger} />,
              danger: true,
              onPress: () => setDeleteTarget(pkg),
            },
          ]
        : []),
    ];
    return list;
  };

  const renderPackageCard = useCallback(
    ({ item: pkg }: { item: ServicePackageRecord }) => {
      const catalogVal = pkg.metrics?.catalogValueAmount ?? 0;
      const isToggling = Boolean(pendingStatusIds[pkg.id]);

      return (
        <SMSCard
          testID={`package-card-${pkg.id}`}
          variant="elevated"
          padded={false}
          style={styles.card}
          onPress={() =>
            router.push(`/(staff)/service-packages/${pkg.id}` as never)
          }
        >
          {/* Image Banner */}
          <View
            style={[
              styles.banner,
              {
                backgroundColor: theme.colors.background,
                borderBottomColor: theme.colors.borderSubtle,
              },
            ]}
          >
            <PackageBannerThumbnail uri={pkg.imageUrl} name={pkg.name} />

            <View style={styles.topBadges}>
              <SMSBadge
                label={pkg.status}
                variant={pkg.status === 'active' ? 'success' : 'warning'}
                size="sm"
              />

              <View style={styles.branchPill}>
                <Building2 size={11} color="#FFFFFF" />
                <Text style={styles.branchPillText}>
                  {pkg.availableEverywhere
                    ? 'All Branches'
                    : `${pkg.enabledBranchCount ?? 0} Branch(es)`}
                </Text>
              </View>
            </View>
          </View>

          {/* Body */}
          <View style={styles.cardBody}>
            <View>
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.md,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {pkg.name}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                  fontFamily: 'monospace',
                  marginTop: 2,
                }}
              >
                /{pkg.slug}
              </Text>
              {pkg.description ? (
                <Text
                  numberOfLines={2}
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: theme.typography.fontSizes.xs,
                    lineHeight: 16,
                    marginTop: 4,
                  }}
                >
                  {pkg.description}
                </Text>
              ) : null}
            </View>

            <PackageSavingsBadge metrics={pkg.metrics} />

            <View
              style={[
                styles.metricsRow,
                { borderTopColor: theme.colors.borderSubtle },
              ]}
            >
              <View style={styles.flex1}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.md,
                    fontWeight: theme.typography.fontWeights.bold,
                    fontFamily: 'monospace',
                  }}
                >
                  {formatCurrency(pkg.packagePriceAmount)}
                </Text>
                {catalogVal > Number(pkg.packagePriceAmount) ? (
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: 10,
                      textDecorationLine: 'line-through',
                    }}
                  >
                    {formatCurrency(catalogVal)}
                  </Text>
                ) : null}
              </View>

              <View style={styles.rightMeta}>
                <View style={styles.metaLine}>
                  <Layers size={12} color={theme.colors.primary} />
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: 11,
                      fontWeight: '600',
                    }}
                  >
                    {pkg.usageLimitType === 'unlimited_within_validity'
                      ? 'Unlimited'
                      : `${pkg.metrics?.totalSessionsIncluded ?? 0} sessions`}
                  </Text>
                </View>
                <View style={styles.metaLine}>
                  <Calendar size={11} color={theme.colors.textMuted} />
                  <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                    {pkg.validityType === 'fixed_date'
                      ? `Until ${pkg.fixedExpiryDate}`
                      : `${pkg.validityDays}d validity`}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.extraMetaRow}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                {pkg.itemCount ?? pkg.items?.length ?? 0} service(s)
                {(pkg.metrics?.estimatedTotalDurationMinutes ?? 0) > 0
                  ? ` • ${formatDurationMinutes(pkg.metrics?.estimatedTotalDurationMinutes)}`
                  : ''}
              </Text>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 11,
                  fontWeight: '700',
                }}
              >
                {pkg.activeCustomerPurchasesCount ?? 0} active sales
              </Text>
            </View>
          </View>

          {/* Footer */}
          <View
            style={[
              styles.cardFooter,
              {
                backgroundColor: theme.colors.background,
                borderTopColor: theme.colors.borderSubtle,
              },
            ]}
          >
            <View style={styles.footerLeft}>
              {canEdit ? (
                <SMSSwitch
                  testID={`package-status-switch-${pkg.id}`}
                  value={pkg.status === 'active'}
                  disabled={isToggling}
                  onValueChange={(nextVal) =>
                    void handleToggleStatus(pkg, nextVal)
                  }
                />
              ) : null}

              {canSell && pkg.status === 'active' ? (
                <SMSButton
                  testID={`package-sell-btn-${pkg.id}`}
                  title="Sell"
                  variant="primary"
                  size="sm"
                  leftIcon={
                    <ShoppingBag size={13} color={theme.colors.onPrimary} />
                  }
                  onPress={() => setSellTarget(pkg)}
                />
              ) : null}
            </View>

            <Pressable
              testID={`package-actions-btn-${pkg.id}`}
              accessibilityRole="button"
              accessibilityLabel={`Actions for ${pkg.name}`}
              onPress={() => setActionTarget(pkg)}
              style={({ pressed }) => [
                styles.moreBtn,
                {
                  backgroundColor: pressed
                    ? theme.colors.cardHover
                    : 'transparent',
                },
              ]}
            >
              <MoreVertical size={18} color={theme.colors.textSecondary} />
            </Pressable>
          </View>
        </SMSCard>
      );
    },
    [canEdit, canSell, handleToggleStatus, pendingStatusIds, router, theme],
  );

  const listHeader = (
    <View style={styles.controlsStack}>
      {canViewPurchases && expiringCount > 0 ? (
        <View
          testID="packages-expiring-banner"
          style={[
            styles.expiringBanner,
            {
              backgroundColor: theme.colors.warningSoft,
              borderColor: theme.colors.warning,
              borderRadius: theme.radius.xl,
            },
          ]}
        >
          <View style={styles.expiringTop}>
            <AlertTriangle size={16} color={theme.colors.warning} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 17,
              }}
            >
              <Text style={{ fontWeight: '700' }}>{expiringCount}</Text> active customer package purchase(s) are expiring within 7 days.
            </Text>
          </View>
          <SMSButton
            testID="packages-review-expiring-btn"
            title="Review Expiring Packages"
            variant="outline"
            size="sm"
            onPress={() =>
              router.push('/(staff)/service-packages/expiring' as never)
            }
          />
        </View>
      ) : null}

      <SMSSearchInput
        testID="packages-search-input"
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder="Search packages by name, slug, or description..."
      />

      <View style={styles.filterRow}>
        <View style={styles.flex1}>
          <SMSDropdown
            testID="packages-status-filter"
            placeholder="All Statuses"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as PackageStatus | '')}
          />
        </View>

        <View style={styles.flex1}>
          <SMSDropdown
            testID="packages-usage-filter"
            placeholder="All Usage Modes"
            options={USAGE_FILTER_OPTIONS}
            value={usageFilter}
            onChange={(val) =>
              setUsageFilter(val as PackageUsageLimitType | '')
            }
          />
        </View>

        {hasFilters ? (
          <SMSIconButton
            testID="packages-reset-filters-btn"
            accessibilityLabel="Reset all filters"
            variant="outline"
            onPress={handleResetFilters}
            icon={<RotateCcw size={16} color={theme.colors.primary} />}
          />
        ) : null}
      </View>
    </View>
  );

  return (
    <ExcludeSuperAdminPackageGate
      title="Service Packages"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
          OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
          OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
        ],
        requiredPermission: 'service_packages.view',
      }}
    >
      <SMSScreen
        scrollable={false}
        padded={false}
        keyboardAware
        header={
          <AppHeader
            testID="service-packages-header"
            title="Service Packages"
            subtitle={
              activeBranch
                ? `${activeBranch.name} • Bundles & customer balances`
                : 'Bundled treatments & session packages'
            }
            onBackPress={() => router.back()}
            rightAction={
              <View style={styles.headerActions}>
                {canViewPurchases ? (
                  <SMSIconButton
                    testID="packages-purchases-nav-btn"
                    accessibilityLabel="Purchases and Redemptions"
                    variant="ghost"
                    onPress={() =>
                      router.push('/(staff)/service-packages/purchases' as never)
                    }
                    icon={<Users size={18} color={theme.colors.onPrimary} />}
                  />
                ) : null}
                {canCreate ? (
                  <SMSButton
                    testID="packages-create-btn"
                    title="Create"
                    variant="secondary"
                    size="sm"
                    leftIcon={<Plus size={14} color={theme.colors.primary} />}
                    onPress={() =>
                      router.push('/(staff)/service-packages/create' as never)
                    }
                  />
                ) : null}
              </View>
            }
          />
        }
      >
        <SMSInfiniteList
          testID="service-packages-infinite-list"
          data={packages}
          renderItem={renderPackageCard}
          keyExtractor={(item) => item.id}
          listHeader={listHeader}
          isLoading={packagesQuery.isLoading}
          isError={packagesQuery.isError}
          error={packagesQuery.error}
          isRefetching={
            packagesQuery.isRefetching && !packagesQuery.isFetchingNextPage
          }
          isFetchingNextPage={packagesQuery.isFetchingNextPage}
          isFetchNextPageError={packagesQuery.isFetchNextPageError}
          hasNextPage={Boolean(packagesQuery.hasNextPage)}
          totalCount={totalCount}
          onLoadMore={() => {
            if (packagesQuery.hasNextPage && !packagesQuery.isFetchingNextPage) {
              void packagesQuery.fetchNextPage();
            }
          }}
          onRefresh={() => void packagesQuery.refetch()}
          onRetryNextPage={() => void packagesQuery.fetchNextPage()}
          emptyTitle="No service packages found"
          emptyDescription={
            hasFilters
              ? 'No service packages match your active filter criteria. Try adjusting or clearing filters.'
              : 'Create your first bundled salon package to offer multi-session treatments and bundle savings.'
          }
          emptyActionLabel={
            hasFilters
              ? 'Clear Filters'
              : canCreate
                ? 'Create First Package'
                : undefined
          }
          onEmptyAction={
            hasFilters
              ? handleResetFilters
              : canCreate
                ? () =>
                    router.push('/(staff)/service-packages/create' as never)
                : undefined
          }
        />

        <PackageEditModal
          visible={Boolean(editTargetId)}
          packageId={editTargetId}
          onClose={() => setEditTargetId(null)}
          onUpdated={() => void packagesQuery.refetch()}
        />

        <SellPackageModal
          visible={Boolean(sellTarget)}
          pkg={sellTarget}
          onClose={() => setSellTarget(null)}
          onSold={() => void packagesQuery.refetch()}
        />

        <PackageActionSheet
          visible={Boolean(actionTarget)}
          title={actionTarget?.name ?? ''}
          subtitle={actionTarget ? `/${actionTarget.slug}` : undefined}
          items={actionTarget ? buildActionItems(actionTarget) : []}
          onClose={() => setActionTarget(null)}
        />

        <SMSConfirmationDialog
          testID="package-delete-dialog"
          visible={Boolean(deleteTarget)}
          title="Delete Service Package"
          message={
            deleteTarget
              ? `Are you sure you want to delete "${deleteTarget.name}"? Packages with active customer purchases cannot be deleted and should be deactivated instead.`
              : ''
          }
          confirmLabel="Delete Package"
          destructive
          loading={mutations.deletePackage.isPending}
          onConfirm={async () => {
            if (!deleteTarget) return;
            try {
              await mutations.deletePackage.mutateAsync(deleteTarget.id);
              setDeleteTarget(null);
            } catch {
              // Toast handled in mutation
            }
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      </SMSScreen>
    </ExcludeSuperAdminPackageGate>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  controlsStack: { gap: 10 },
  expiringBanner: { padding: 12, borderWidth: 1, gap: 10 },
  expiringTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex1: { flex: 1 },
  card: { overflow: 'hidden' },
  banner: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderBottomWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderWrap: { opacity: 0.45 },
  topBadges: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  branchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.68)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  branchPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  cardBody: { padding: 14, gap: 10 },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  rightMeta: { alignItems: 'flex-end', gap: 2 },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  extraMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  footerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  moreBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
