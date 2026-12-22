import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  CheckSquare,
  Eye,
  Mail,
  MoreVertical,
  Phone,
  RefreshCw,
  RotateCcw,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { AppHeader, SMSInfiniteList, SMSScreen } from '@/components/layout';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSIconButton,
  SMSTabs,
} from '@/components/ui';
import { ExcludeSuperAdminPackageGate } from '../components/ExcludeSuperAdminPackageGate';
import {
  DEFAULT_PACKAGE_PAGE_LIMIT,
  useInfiniteExpiringPackagesQuery,
  useInfinitePackagePurchasesQuery,
  useServicePackageMutations,
} from '../hooks/useServicePackages';
import { PurchaseDetailModal } from '../components/PurchaseDetailModal';
import { RedeemPackageModal } from '../components/RedeemPackageModal';
import { PackageActionSheet } from '../components/PackageActionSheet';
import type { PackagePurchaseRecord, PurchaseStatus } from '../types';
import {
  formatCurrency,
  getPurchaseStatusMeta,
} from '../utils/packageValidation';

type PurchasesTabMode = 'all' | 'expiring';

export interface PackagePurchasesScreenProps {
  initialMode?: PurchasesTabMode;
}

const STATUS_OPTIONS = [
  { value: '', label: 'All Purchase Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'fully_used', label: 'Fully Used' },
  { value: 'expired', label: 'Expired' },
  { value: 'cancelled', label: 'Cancelled' },
] as const;

const EXPIRING_WINDOWS = [
  { value: '7', label: 'Expiring within 7 days' },
  { value: '14', label: 'Expiring within 14 days' },
  { value: '30', label: 'Expiring within 30 days' },
] as const;

export function PackagePurchasesScreen({
  initialMode = 'all',
}: PackagePurchasesScreenProps) {
  const router = useRouter();
  const theme = useSmsTheme();
  const { can } = usePermission();
  const { selectedBranch, branches } = useBranch();
  const activeBranch = selectedBranch ?? branches[0] ?? null;
  const effectiveBranchId = activeBranch?.id ?? '';

  const canRedeem = can('service_packages.redeem');

  const [tab, setTab] = useState<PurchasesTabMode>(initialMode);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PurchaseStatus | ''>('');
  const [expiringDays, setExpiringDays] = useState('7');

  const [selectedPurchaseId, setSelectedPurchaseId] = useState<string | null>(
    null,
  );
  const [redeemPurchase, setRedeemPurchase] =
    useState<PackagePurchaseRecord | null>(null);
  const [actionTarget, setActionTarget] =
    useState<PackagePurchaseRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const purchasesQuery = useInfinitePackagePurchasesQuery({
    limit: DEFAULT_PACKAGE_PAGE_LIMIT,
    search: debouncedSearch,
    status: statusFilter,
    branchId: effectiveBranchId || undefined,
    enabled: tab === 'all',
  });

  const expiringQuery = useInfiniteExpiringPackagesQuery({
    limit: DEFAULT_PACKAGE_PAGE_LIMIT,
    days: Number(expiringDays),
    branchId: effectiveBranchId || undefined,
    enabled: tab === 'expiring',
  });

  const mutations = useServicePackageMutations();

  const activeQuery = tab === 'expiring' ? expiringQuery : purchasesQuery;
  const rows = useMemo(
    () => activeQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [activeQuery.data?.pages],
  );
  const totalCount = activeQuery.data?.pages?.[0]?.total ?? rows.length;

  const hasFilters = Boolean(searchInput || statusFilter);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('');
  };

  const renderPurchaseCard = useCallback(
    ({ item: p }: { item: PackagePurchaseRecord }) => {
      const itemList = p.items || p.remainingItems || [];
      const statusMeta = getPurchaseStatusMeta(p.status);
      const canRedeemRow =
        canRedeem && (p.status === 'active' || tab === 'expiring');

      return (
        <SMSCard
          testID={`purchase-card-${p.id}`}
          variant="elevated"
          style={styles.card}
          onPress={() => setSelectedPurchaseId(p.id)}
        >
          <View style={styles.rowBetween}>
            <View style={styles.flex1}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.md,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {p.customer?.fullName}
              </Text>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                  marginTop: 1,
                }}
              >
                {p.packageName} • {p.branch?.name}
              </Text>
            </View>

            <SMSBadge
              label={statusMeta.label}
              variant={statusMeta.variant}
              size="sm"
            />
          </View>

          {p.customer?.phoneNumber || p.customer?.email ? (
            <View style={styles.contactLine}>
              {p.customer?.phoneNumber ? (
                <View style={styles.contactChip}>
                  <Phone size={11} color={theme.colors.textMuted} />
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {p.customer.phoneNumber}
                  </Text>
                </View>
              ) : null}
              {p.customer?.email ? (
                <View style={styles.contactChip}>
                  <Mail size={11} color={theme.colors.textMuted} />
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {p.customer.email}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <View
            style={[
              styles.dividerRow,
              {
                borderTopColor: theme.colors.borderSubtle,
                borderBottomColor: theme.colors.borderSubtle,
              },
            ]}
          >
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: '700',
                fontFamily: 'monospace',
              }}
            >
              {formatCurrency(p.pricePaidAmount)}
            </Text>

            <View style={styles.expiryCol}>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                Expires <Text style={{ fontWeight: '700' }}>{p.expiryDate}</Text>
              </Text>
              {typeof p.daysRemaining === 'number' && p.daysRemaining >= 0 ? (
                <View style={styles.countdownRow}>
                  {p.isExpiringSoon ? (
                    <AlertTriangle size={11} color={theme.colors.warning} />
                  ) : null}
                  <Text
                    style={{
                      color:
                        p.daysRemaining <= 7
                          ? theme.colors.warning
                          : theme.colors.textMuted,
                      fontSize: 10,
                      fontWeight: p.daysRemaining <= 7 ? '700' : '400',
                    }}
                  >
                    {p.daysRemaining === 0
                      ? 'Expires today'
                      : `${p.daysRemaining} day(s) left`}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.balanceBadges}>
            {itemList.map((item) => (
              <SMSBadge
                key={item.purchaseItemId || item.serviceId}
                label={`${item.serviceName}: ${
                  item.quantityRemaining !== null
                    ? `${item.quantityRemaining}/${item.quantityIncluded}`
                    : `∞ (${item.quantityUsed} used)`
                }`}
                variant="neutral"
                size="sm"
              />
            ))}
          </View>

          <View style={styles.cardActions}>
            <SMSButton
              testID={`purchase-view-ledger-${p.id}`}
              title="View Ledger"
              variant="outline"
              size="sm"
              leftIcon={<Eye size={13} color={theme.colors.primary} />}
              onPress={() => setSelectedPurchaseId(p.id)}
              style={styles.flex1}
            />
            {canRedeemRow ? (
              <SMSButton
                testID={`purchase-redeem-btn-${p.id}`}
                title="Redeem"
                variant="primary"
                size="sm"
                leftIcon={
                  <CheckSquare size={13} color={theme.colors.onPrimary} />
                }
                onPress={() => setRedeemPurchase({ ...p, items: itemList })}
                style={styles.flex1}
              />
            ) : null}
            <Pressable
              onPress={() => setActionTarget({ ...p, items: itemList })}
              style={styles.moreBtn}
              accessibilityLabel={`Actions for ${p.customer?.fullName || 'purchase'}`}
            >
              <MoreVertical size={17} color={theme.colors.textSecondary} />
            </Pressable>
          </View>
        </SMSCard>
      );
    },
    [canRedeem, tab, theme],
  );

  const listHeader = (
    <View style={styles.controlsStack}>
      <SMSTabs<PurchasesTabMode>
        testID="purchases-mode-tabs"
        items={[
          { key: 'all', label: 'All Purchases' },
          { key: 'expiring', label: 'Expiring Alerts' },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {tab === 'all' ? (
        <View style={styles.filterBlock}>
          <SMSSearchInput
            testID="purchases-search-input"
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Search customer, phone, or package..."
          />
          <View style={styles.filterRow}>
            <View style={styles.flex1}>
              <SMSDropdown
                testID="purchases-status-filter"
                placeholder="All Purchase Statuses"
                options={STATUS_OPTIONS}
                value={statusFilter}
                onChange={(val) => setStatusFilter(val as PurchaseStatus | '')}
              />
            </View>
            {hasFilters ? (
              <SMSIconButton
                testID="purchases-reset-btn"
                accessibilityLabel="Reset filters"
                variant="outline"
                onPress={handleResetFilters}
                icon={<RotateCcw size={16} color={theme.colors.primary} />}
              />
            ) : null}
          </View>
        </View>
      ) : (
        <SMSDropdown
          testID="purchases-expiring-window"
          label="Expiry Window"
          options={EXPIRING_WINDOWS}
          value={expiringDays}
          onChange={(val) => setExpiringDays(val || '7')}
        />
      )}
    </View>
  );

  return (
    <ExcludeSuperAdminPackageGate
      title="Customer Package Purchases"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
          OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
        ],
        requiredPermission: 'service_packages.purchase_history',
      }}
    >
      <SMSScreen
        scrollable={false}
        padded={false}
        keyboardAware
        header={
          <AppHeader
            testID="purchases-header"
            title="Package Purchases"
            subtitle="Balances, redemptions & expiry alerts"
            onBackPress={() => router.back()}
            rightAction={
              <SMSButton
                testID="purchases-sync-expiry-btn"
                title="Sync Expiry"
                variant="secondary"
                size="sm"
                loading={mutations.reconcileExpiry.isPending}
                leftIcon={
                  <RefreshCw size={13} color={theme.colors.primary} />
                }
                onPress={() => void mutations.reconcileExpiry.mutateAsync()}
              />
            }
          />
        }
      >
        <SMSInfiniteList
          testID="purchases-infinite-list"
          data={rows}
          renderItem={renderPurchaseCard}
          keyExtractor={(item) => item.id}
          listHeader={listHeader}
          isLoading={activeQuery.isLoading}
          isError={activeQuery.isError}
          error={activeQuery.error}
          isRefetching={
            activeQuery.isRefetching && !activeQuery.isFetchingNextPage
          }
          isFetchingNextPage={activeQuery.isFetchingNextPage}
          isFetchNextPageError={activeQuery.isFetchNextPageError}
          hasNextPage={Boolean(activeQuery.hasNextPage)}
          totalCount={totalCount}
          onLoadMore={() => {
            if (activeQuery.hasNextPage && !activeQuery.isFetchingNextPage) {
              void activeQuery.fetchNextPage();
            }
          }}
          onRefresh={() => void activeQuery.refetch()}
          onRetryNextPage={() => void activeQuery.fetchNextPage()}
          emptyTitle={
            tab === 'expiring'
              ? 'No packages expiring soon'
              : 'No customer purchases found'
          }
          emptyDescription={
            tab === 'expiring'
              ? `No active customer packages are expiring within the next ${expiringDays} days.`
              : 'No customer package purchases match your filter criteria.'
          }
        />

        <PurchaseDetailModal
          visible={Boolean(selectedPurchaseId)}
          purchaseId={selectedPurchaseId}
          onClose={() => setSelectedPurchaseId(null)}
          onOpenRedeem={(detail) => {
            setSelectedPurchaseId(null);
            setRedeemPurchase(detail);
          }}
        />

        <RedeemPackageModal
          visible={Boolean(redeemPurchase)}
          purchase={redeemPurchase}
          onClose={() => setRedeemPurchase(null)}
          onRedeemed={() => void activeQuery.refetch()}
        />

        <PackageActionSheet
          visible={Boolean(actionTarget)}
          title={actionTarget?.customer?.fullName ?? 'Purchase Actions'}
          subtitle={actionTarget?.packageName}
          items={
            actionTarget
              ? [
                  {
                    key: 'ledger',
                    label: 'View Ledger',
                    icon: <Eye size={18} color={theme.colors.primary} />,
                    onPress: () => setSelectedPurchaseId(actionTarget.id),
                  },
                  ...(canRedeem &&
                  (actionTarget.status === 'active' || tab === 'expiring')
                    ? [
                        {
                          key: 'redeem',
                          label: 'Redeem Session',
                          icon: (
                            <CheckSquare
                              size={18}
                              color={theme.colors.success}
                            />
                          ),
                          onPress: () => setRedeemPurchase(actionTarget),
                        },
                      ]
                    : []),
                ]
              : []
          }
          onClose={() => setActionTarget(null)}
        />
      </SMSScreen>
    </ExcludeSuperAdminPackageGate>
  );
}

const styles = StyleSheet.create({
  controlsStack: { gap: 10 },
  filterBlock: { gap: 8 },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex1: { flex: 1 },
  card: { gap: 10 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  contactLine: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  contactChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  expiryCol: { alignItems: 'flex-end' },
  countdownRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  balanceBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  moreBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
