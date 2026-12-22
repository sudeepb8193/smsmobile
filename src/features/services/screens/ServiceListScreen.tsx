import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  MoreVertical,
  Plus,
  RefreshCw,
  RotateCcw,
  Scissors,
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
} from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import { useAllCategoriesQuery } from '@/features/service-category';
import {
  DEFAULT_SERVICE_PAGE_LIMIT,
  useInfiniteServicesQuery,
  useServiceMutations,
} from '../hooks/useServices';
import { QuickEditPriceModal } from '../components/QuickEditPriceModal';
import { QuickEditStatusModal } from '../components/QuickEditStatusModal';
import { ServiceActionSheet } from '../components/ServiceActionSheet';
import type { ServiceRecord, ServiceStatus } from '../types';

function ServiceCardThumbnail({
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
      <Scissors size={28} color={theme.colors.primary} />
    </View>
  );
}

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'discontinued', label: 'Discontinued' },
] as const;

const BOOKING_FILTER_OPTIONS = [
  { value: '', label: 'All Booking Channels' },
  { value: 'true', label: 'Online Booking Available' },
  { value: 'false', label: 'Walk-in / POS Only' },
] as const;

export function ServiceListScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { can } = usePermission();
  const {
    isSuperAdmin,
    effectiveOrgId,
    organisations,
    setSelectedOrganization,
    branches,
    selectedBranch,
    setSelectedBranch,
  } = useBranch();

  const activeBranch = selectedBranch ?? branches[0] ?? null;
  const activeBranchId = activeBranch?.id ?? null;

  const canCreate = can('services.create');
  const canEdit = can('services.edit');
  const canDelete = can('services.delete');

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [statusFilter, setStatusFilter] = useState<ServiceStatus | ''>('');
  const [onlineBookingFilter, setOnlineBookingFilter] = useState<
    '' | 'true' | 'false'
  >('');

  const [quickPriceService, setQuickPriceService] =
    useState<ServiceRecord | null>(null);
  const [quickStatusService, setQuickStatusService] =
    useState<ServiceRecord | null>(null);
  const [actionSheetService, setActionSheetService] =
    useState<ServiceRecord | null>(null);
  const [deletingServiceId, setDeletingServiceId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const categoriesQuery = useAllCategoriesQuery({
    organizationId: effectiveOrgId,
    includeInactive: false,
    enabled: Boolean(effectiveOrgId),
  });

  const categoryOptions = useMemo(() => {
    const cats = categoriesQuery.data ?? [];
    const flat: { value: string; label: string }[] = [
      { value: '', label: 'All Categories' },
    ];
    for (const c of cats) {
      flat.push({ value: c.id, label: c.name });
      for (const child of c.children ?? []) {
        flat.push({ value: child.id, label: `${c.name} > ${child.name}` });
      }
    }
    return flat;
  }, [categoriesQuery.data]);

  const servicesQuery = useInfiniteServicesQuery({
    organizationId: effectiveOrgId,
    branchId: activeBranchId,
    search: debouncedSearch,
    categoryId: categoryId || undefined,
    status: statusFilter || undefined,
    onlineBookingEnabled:
      onlineBookingFilter === 'true'
        ? true
        : onlineBookingFilter === 'false'
          ? false
          : undefined,
    limit: DEFAULT_SERVICE_PAGE_LIMIT,
    enabled: Boolean(effectiveOrgId),
  });

  const mutations = useServiceMutations(effectiveOrgId);

  const services = useMemo(
    () => servicesQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [servicesQuery.data?.pages],
  );

  const totalCount =
    servicesQuery.data?.pages?.[0]?.pagination?.total ?? services.length;

  const hasActiveFilters = Boolean(
    searchTerm || categoryId || statusFilter || onlineBookingFilter,
  );

  const handleResetFilters = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setCategoryId('');
    setStatusFilter('');
    setOnlineBookingFilter('');
  };

  const renderServiceCard = useCallback(
    ({ item: svc }: { item: ServiceRecord }) => {
      const effectivePrice = Number(
        svc.effectiveBranchPrice ?? svc.basePriceAmount ?? 0,
      );
      const basePrice = Number(svc.basePriceAmount ?? 0);
      const effectiveDuration =
        svc.effectiveBranchDuration ?? svc.baseDurationMinutes;
      const statusVariant =
        svc.status === 'active'
          ? 'success'
          : svc.status === 'discontinued'
            ? 'danger'
            : 'warning';

      return (
        <SMSCard
          testID={`service-card-${svc.id}`}
          variant="elevated"
          padded={false}
          style={styles.card}
          onPress={() => router.push(`/(staff)/services/${svc.id}` as never)}
        >
          {/* Media Banner */}
          <View
            style={[
              styles.banner,
              {
                backgroundColor: theme.colors.background,
                borderBottomColor: theme.colors.borderSubtle,
              },
            ]}
          >
            <ServiceCardThumbnail
              uri={svc.effectiveThumbnail}
              name={svc.name}
            />

            <View style={styles.topBadges}>
              <SMSBadge
                label={svc.status}
                variant={statusVariant}
                size="sm"
              />

              <View
                style={[
                  styles.channelPill,
                  {
                    backgroundColor: svc.onlineBookingEnabled
                      ? theme.colors.success
                      : 'rgba(0,0,0,0.68)',
                  },
                ]}
              >
                {svc.onlineBookingEnabled ? (
                  <CheckCircle2 size={11} color="#FFFFFF" />
                ) : (
                  <AlertCircle size={11} color="#FFFFFF" />
                )}
                <Text style={styles.channelPillText}>
                  {svc.onlineBookingEnabled ? 'Online' : 'Walk-in'}
                </Text>
              </View>
            </View>

            <View style={styles.categoryPill}>
              <Text style={styles.channelPillText}>
                {svc.category?.name || 'Uncategorized'}
              </Text>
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
                {svc.name}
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
                /{svc.slug}
              </Text>
              {svc.description ? (
                <Text
                  numberOfLines={2}
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: theme.typography.fontSizes.xs,
                    lineHeight: 16,
                    marginTop: 4,
                  }}
                >
                  {svc.description}
                </Text>
              ) : null}
            </View>

            <View
              style={[
                styles.priceDurationRow,
                { borderTopColor: theme.colors.borderSubtle },
              ]}
            >
              <View style={styles.flex1}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.md,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  ₹{effectivePrice.toFixed(2)}
                </Text>
                <Text
                  style={{
                    color: svc.isBranchOverrideApplied
                      ? theme.colors.primary
                      : theme.colors.textMuted,
                    fontSize: 10,
                    fontWeight: svc.isBranchOverrideApplied ? '700' : '500',
                  }}
                >
                  {svc.isBranchOverrideApplied
                    ? `Branch Override (Base ₹${basePrice.toFixed(2)})`
                    : 'Org Base Price'}
                </Text>
              </View>

              <View style={styles.durationWrap}>
                <Clock size={13} color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.semibold,
                  }}
                >
                  {effectiveDuration}m
                </Text>
              </View>
            </View>

            {/* Indicators */}
            <View style={styles.indicatorRow}>
              <SMSBadge
                label={
                  svc.isBranchOverrideApplied
                    ? 'Branch Override Active'
                    : svc.hasBranchPricing
                      ? 'Other Overrides'
                      : 'Org Base'
                }
                variant={svc.isBranchOverrideApplied ? 'primary' : 'neutral'}
                size="sm"
              />
              <SMSBadge
                label={
                  svc.hasBranchRestrictions ? 'Restricted' : 'All Branches'
                }
                variant={svc.hasBranchRestrictions ? 'warning' : 'success'}
                size="sm"
              />
            </View>
          </View>

          {/* Footer Quick Actions */}
          <View
            style={[
              styles.cardFooter,
              {
                backgroundColor: theme.colors.background,
                borderTopColor: theme.colors.borderSubtle,
              },
            ]}
          >
            <View style={styles.quickActionGroup}>
              {canEdit ? (
                <>
                  <SMSButton
                    testID={`service-quick-price-${svc.id}`}
                    title="Price"
                    variant="ghost"
                    size="sm"
                    leftIcon={
                      <DollarSign size={14} color={theme.colors.success} />
                    }
                    onPress={() => setQuickPriceService(svc)}
                  />
                  <SMSButton
                    testID={`service-quick-status-${svc.id}`}
                    title="Status"
                    variant="ghost"
                    size="sm"
                    onPress={() => setQuickStatusService(svc)}
                  />
                </>
              ) : null}
            </View>

            <Pressable
              testID={`service-actions-btn-${svc.id}`}
              accessibilityRole="button"
              accessibilityLabel={`Actions for ${svc.name}`}
              onPress={() => setActionSheetService(svc)}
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
    [canEdit, router, theme],
  );

  const listHeader = (
    <View style={styles.controlsStack}>
      {isSuperAdmin && organisations.length > 0 ? (
        <SMSDropdown
          testID="service-org-select"
          label="Organisation Scope"
          options={organisations.map((org) => ({
            value: org.id,
            label: org.name,
          }))}
          value={effectiveOrgId ?? ''}
          onChange={(orgId) => {
            const found = organisations.find((o) => o.id === orgId) ?? null;
            void setSelectedOrganization(found);
          }}
        />
      ) : null}

      {branches.length > 1 ? (
        <SMSDropdown
          testID="service-branch-select"
          label="Active Branch"
          options={branches.map((b) => ({
            value: b.id,
            label: `${b.name}${b.code ? ` (${b.code})` : ''}`,
          }))}
          value={activeBranchId ?? ''}
          onChange={(branchId) => {
            const found = branches.find((b) => b.id === branchId) ?? null;
            void setSelectedBranch(found);
          }}
        />
      ) : null}

      <SMSSearchInput
        testID="service-search-input"
        value={searchTerm}
        onChangeText={setSearchTerm}
        placeholder="Search service by name or slug..."
      />

      <View style={styles.filterGrid}>
        <View style={styles.filterHalf}>
          <SMSDropdown
            testID="service-category-filter"
            searchable
            placeholder="All Categories"
            options={categoryOptions}
            value={categoryId}
            onChange={setCategoryId}
          />
        </View>
        <View style={styles.filterHalf}>
          <SMSDropdown
            testID="service-status-filter"
            placeholder="All Statuses"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as ServiceStatus | '')}
          />
        </View>
      </View>

      <View style={styles.bookingFilterRow}>
        <View style={styles.flex1}>
          <SMSDropdown
            testID="service-booking-filter"
            placeholder="All Booking Channels"
            options={BOOKING_FILTER_OPTIONS}
            value={onlineBookingFilter}
            onChange={(val) =>
              setOnlineBookingFilter(val as '' | 'true' | 'false')
            }
          />
        </View>

        {hasActiveFilters ? (
          <SMSIconButton
            testID="service-reset-filters-btn"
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
    <RoutePermissionGate
      title="Service Management"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
          OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
          OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
        ],
        requiredPermission: 'services.view',
      }}
    >
      <SMSScreen
        scrollable={false}
        padded={false}
        keyboardAware
        header={
          <AppHeader
            testID="services-header"
            title="Service Management"
            subtitle={
              activeBranch
                ? `${activeBranch.name} • Catalog, pricing & resources`
                : 'Master catalog, pricing & resources'
            }
            onBackPress={() => router.back()}
            rightAction={
              <View style={styles.headerActions}>
                <SMSIconButton
                  testID="services-refresh-btn"
                  accessibilityLabel="Refresh services"
                  variant="ghost"
                  onPress={() => void servicesQuery.refetch()}
                  icon={
                    <RefreshCw size={18} color={theme.colors.onPrimary} />
                  }
                />
                {canCreate ? (
                  <SMSButton
                    testID="services-add-btn"
                    title="Add Service"
                    variant="secondary"
                    size="sm"
                    leftIcon={<Plus size={14} color={theme.colors.primary} />}
                    onPress={() => router.push('/(staff)/services/create' as never)}
                  />
                ) : null}
              </View>
            }
          />
        }
      >
        <SMSInfiniteList
          testID="services-infinite-list"
          data={services}
          renderItem={renderServiceCard}
          keyExtractor={(item) => item.id}
          listHeader={listHeader}
          isLoading={servicesQuery.isLoading}
          isError={servicesQuery.isError}
          error={servicesQuery.error}
          isRefetching={
            servicesQuery.isRefetching && !servicesQuery.isFetchingNextPage
          }
          isFetchingNextPage={servicesQuery.isFetchingNextPage}
          isFetchNextPageError={servicesQuery.isFetchNextPageError}
          hasNextPage={Boolean(servicesQuery.hasNextPage)}
          totalCount={totalCount}
          onLoadMore={() => {
            if (servicesQuery.hasNextPage && !servicesQuery.isFetchingNextPage) {
              void servicesQuery.fetchNextPage();
            }
          }}
          onRefresh={() => void servicesQuery.refetch()}
          onRetryNextPage={() => void servicesQuery.fetchNextPage()}
          emptyTitle="No services found"
          emptyDescription={
            hasActiveFilters || activeBranchId
              ? 'No salon services match your active filter criteria. Try adjusting your filters.'
              : 'Start by adding your first bookable service to build the salon catalog.'
          }
          emptyActionLabel={
            hasActiveFilters
              ? 'Reset Filters'
              : canCreate
                ? 'Create First Service'
                : undefined
          }
          onEmptyAction={
            hasActiveFilters
              ? handleResetFilters
              : canCreate
                ? () => router.push('/(staff)/services/create' as never)
                : undefined
          }
        />

        <QuickEditPriceModal
          key={quickPriceService?.id ?? 'closed-price'}
          visible={Boolean(quickPriceService)}
          onClose={() => setQuickPriceService(null)}
          service={quickPriceService}
          isLoading={mutations.quickEditPrice.isPending}
          onSave={async (id, price) => {
            await mutations.quickEditPrice.mutateAsync({ id, price });
            setQuickPriceService(null);
          }}
        />

        <QuickEditStatusModal
          key={quickStatusService?.id ?? 'closed-status'}
          visible={Boolean(quickStatusService)}
          onClose={() => setQuickStatusService(null)}
          service={quickStatusService}
          isLoading={mutations.quickEditStatus.isPending}
          onSave={async (id, status) => {
            await mutations.quickEditStatus.mutateAsync({ id, status });
            setQuickStatusService(null);
          }}
        />

        <ServiceActionSheet
          visible={Boolean(actionSheetService)}
          service={actionSheetService}
          canEdit={canEdit}
          canDelete={canDelete}
          onClose={() => setActionSheetService(null)}
          onView={(svc) =>
            router.push(`/(staff)/services/${svc.id}` as never)
          }
          onEdit={(svc) =>
            router.push(`/(staff)/services/${svc.id}/edit` as never)
          }
          onQuickPrice={setQuickPriceService}
          onQuickStatus={setQuickStatusService}
          onDelete={(svc) => setDeletingServiceId(svc.id)}
        />

        <SMSConfirmationDialog
          testID="service-delete-dialog"
          visible={Boolean(deletingServiceId)}
          title="Delete Service"
          message="Are you sure you want to delete this service? If past customer appointments, package logs, or transactions reference it, deletion will be blocked and Discontinued status will be recommended."
          confirmLabel="Delete Service"
          destructive
          loading={mutations.deleteService.isPending}
          onConfirm={async () => {
            if (!deletingServiceId) return;
            try {
              await mutations.deleteService.mutateAsync(deletingServiceId);
              setDeletingServiceId(null);
            } catch {
              // Error toast handled in mutation
            }
          }}
          onCancel={() => setDeletingServiceId(null)}
        />
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  controlsStack: { gap: 10 },
  filterGrid: { flexDirection: 'row', gap: 8 },
  filterHalf: { flex: 1 },
  bookingFilterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex1: { flex: 1 },
  card: { overflow: 'hidden' },
  banner: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderBottomWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.45,
  },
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
  channelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  categoryPill: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  channelPillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  cardBody: { padding: 14, gap: 10 },
  priceDurationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  durationWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  indicatorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  quickActionGroup: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  moreBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
