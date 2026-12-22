import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  Calendar,
  ExternalLink,
  Layers,
  Package,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission, useToast } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { normalizeApiError } from '@/lib/api/errors';
import { useResolvedImageSource } from '@/lib/media/mediaService';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDropdown } from '@/components/forms';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSIconButton,
  SMSInput,
  SMSSwitch,
  SMSTabs,
} from '@/components/ui';
import { ExcludeSuperAdminPackageGate } from '../components/ExcludeSuperAdminPackageGate';
import { servicePackagesApi } from '../api/servicePackages.api';
import {
  useInfinitePackagePurchasesQuery,
  useServicePackageDetailQuery,
  useServicePackageMutations,
} from '../hooks/useServicePackages';
import { PackageSavingsBadge } from '../components/PackageSavingsBadge';
import { PackageEditModal } from '../components/PackageEditModal';
import { SellPackageModal } from '../components/SellPackageModal';
import { PurchaseDetailModal } from '../components/PurchaseDetailModal';
import { RedeemPackageModal } from '../components/RedeemPackageModal';
import type {
  PackageLookupService,
  PackagePurchaseRecord,
} from '../types';
import {
  formatCurrency,
  formatDurationMinutes,
  getPurchaseStatusMeta,
  MAX_SESSION_QUANTITY,
  sanitizeIntegerInput,
  validatePositiveInt,
} from '../utils/packageValidation';

type PackageDetailTabKey = 'overview' | 'branches' | 'purchases';

function PackageHeroThumb({ uri, name }: { uri?: string | null; name: string }) {
  const theme = useSmsTheme();
  const source = useResolvedImageSource(uri ?? '');

  return (
    <View
      style={[
        styles.thumbBox,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.xl,
        },
      ]}
    >
      {uri && source ? (
        <Image
          source={source}
          accessibilityLabel={name}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <Package size={22} color={theme.colors.primary} />
      )}
    </View>
  );
}

export interface PackageDetailScreenProps {
  packageIdOverride?: string;
  initialTab?: PackageDetailTabKey;
}

export function PackageDetailScreen({
  packageIdOverride,
  initialTab = 'overview',
}: PackageDetailScreenProps = {}) {
  const router = useRouter();
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const packageId = packageIdOverride ?? (Array.isArray(id) ? id[0] : id);

  const { can, canAccessRoute } = usePermission();
  const isOwner = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER] });
  const canEdit = can('service_packages.edit');
  const canBranchAvail = can('service_packages.branch_availability');
  const canSell = can('service_packages.sell');
  const canViewPurchases = can('service_packages.purchase_history');

  const [activeTab, setActiveTab] = useState<PackageDetailTabKey>(initialTab);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showSellModal, setShowSellModal] = useState(false);
  const [selectedPurchaseId, setSelectedPurchaseId] = useState<string | null>(
    null,
  );
  const [redeemPurchase, setRedeemPurchase] =
    useState<PackagePurchaseRecord | null>(null);

  const [editingComposition, setEditingComposition] = useState(false);
  const [draftItems, setDraftItems] = useState<
    {
      serviceId: string;
      serviceName?: string;
      basePriceAmount?: number;
      quantityIncluded: string | number | null;
    }[]
  >([]);
  const [catalogServices, setCatalogServices] = useState<PackageLookupService[]>(
    [],
  );
  const [serviceToAdd, setServiceToAdd] = useState('');

  const [draftEverywhereOverride, setDraftEverywhereOverride] = useState<
    boolean | null
  >(null);
  const [draftBranchesOverride, setDraftBranchesOverride] = useState<
    { branchId: string; branchName: string; isAvailable: boolean }[] | null
  >(null);

  const detailQuery = useServicePackageDetailQuery(packageId);
  const purchasesQuery = useInfinitePackagePurchasesQuery({
    packageId,
    limit: 20,
    enabled: Boolean(packageId) && canViewPurchases,
  });
  const mutations = useServicePackageMutations();

  useEffect(() => {
    if (!editingComposition) return;
    servicePackagesApi
      .lookupServices({ status: 'active', limit: 100 })
      .then((list) => setCatalogServices(Array.isArray(list) ? list : []))
      .catch(() => undefined);
  }, [editingComposition]);

  const pkg = detailQuery.data;
  const purchases = useMemo(
    () => purchasesQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [purchasesQuery.data?.pages],
  );

  const draftEverywhere =
    draftEverywhereOverride !== null
      ? draftEverywhereOverride
      : Boolean(pkg?.availableEverywhere);
  const draftBranches =
    draftBranchesOverride ??
    (pkg?.branchAvailability || []).map((b) => ({
      branchId: b.branchId,
      branchName: b.branchName,
      isAvailable: b.isAvailable,
    }));

  const tabs = useMemo(
    () => [
      {
        key: 'overview' as const,
        label: 'Included Services',
        badgeCount: pkg?.items?.length ?? 0,
      },
      {
        key: 'branches' as const,
        label: 'Branch Availability',
        badgeCount: pkg?.branchAvailability?.length ?? 0,
      },
      ...(canViewPurchases
        ? [
            {
              key: 'purchases' as const,
              label: 'Customer Purchases',
              badgeCount: purchases.length,
            },
          ]
        : []),
    ],
    [
      canViewPurchases,
      pkg?.branchAvailability?.length,
      pkg?.items?.length,
      purchases.length,
    ],
  );

  const handleStartEditComposition = () => {
    if (!pkg) return;
    setDraftItems(
      (pkg.items || []).map((i) => ({
        serviceId: i.serviceId,
        serviceName: i.service?.name,
        basePriceAmount: i.service?.basePriceAmount,
        quantityIncluded:
          i.quantityIncluded !== null && i.quantityIncluded !== undefined
            ? String(i.quantityIncluded)
            : null,
      })),
    );
    setEditingComposition(true);
  };

  const handleSaveComposition = async () => {
    if (!pkg || draftItems.length === 0) return;
    if (pkg.usageLimitType === 'fixed_count') {
      for (const item of draftItems) {
        const err = validatePositiveInt(item.quantityIncluded, {
          required: true,
          min: 1,
          max: MAX_SESSION_QUANTITY,
          label: `${item.serviceName || 'Service'} session count`,
        });
        if (err) {
          showToast({ message: err, variant: 'error' });
          return;
        }
      }
    }

    try {
      await mutations.replaceComposition.mutateAsync({
        packageId: pkg.id,
        items: draftItems.map((i) => ({
          serviceId: i.serviceId,
          quantityIncluded:
            pkg.usageLimitType === 'fixed_count'
              ? Number(i.quantityIncluded)
              : null,
        })),
      });
      setEditingComposition(false);
      void detailQuery.refetch();
    } catch {
      // Toast handled in mutation
    }
  };

  const handleSaveBranchAvailability = async () => {
    if (!pkg) return;
    try {
      await mutations.updateBranchAvailability.mutateAsync({
        packageId: pkg.id,
        payload: {
          ...(isOwner ? { availableEverywhere: draftEverywhere } : {}),
          ...(!draftEverywhere || !isOwner
            ? {
                branches: draftBranches.map((b) => ({
                  branchId: b.branchId,
                  isAvailable: b.isAvailable,
                })),
              }
            : {}),
        },
      });
      setDraftEverywhereOverride(null);
      setDraftBranchesOverride(null);
      void detailQuery.refetch();
    } catch {
      // Toast handled in mutation
    }
  };

  const availableAddServiceOptions = catalogServices
    .filter((s) => !draftItems.some((d) => d.serviceId === s.id))
    .map((s) => ({
      value: s.id,
      label: `${s.name} (${formatCurrency(s.basePriceAmount)})`,
    }));

  return (
    <ExcludeSuperAdminPackageGate
      title="Package Details"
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
        scrollable
        keyboardAware
        header={
          <AppHeader
            testID="package-detail-header"
            title={pkg?.name ?? 'Package Details'}
            subtitle={pkg ? `/${pkg.slug}` : 'Bundle composition & rules'}
            onBackPress={() => router.back()}
            rightAction={
              canEdit && pkg ? (
                <SMSButton
                  testID="package-detail-edit-btn"
                  title="Edit"
                  variant="secondary"
                  size="sm"
                  leftIcon={<Pencil size={14} color={theme.colors.primary} />}
                  onPress={() => setShowEditModal(true)}
                />
              ) : undefined
            }
          />
        }
      >
        {detailQuery.isLoading ? (
          <SMSLoading label="Loading service package details..." />
        ) : detailQuery.isError || !pkg ? (
          <SMSErrorState
            title="Package Not Found"
            message={
              normalizeApiError(detailQuery.error).message ||
              'Service package could not be retrieved or has been removed.'
            }
            retryLabel="Retry"
            onRetry={() => void detailQuery.refetch()}
          />
        ) : (
          <View style={styles.content}>
            {/* Hero Card */}
            <SMSCard variant="elevated" style={styles.card}>
              <View style={styles.heroRow}>
                <PackageHeroThumb uri={pkg.imageUrl} name={pkg.name} />
                <View style={styles.flex1}>
                  <View style={styles.titleRow}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.lg,
                        fontWeight: theme.typography.fontWeights.bold,
                        flex: 1,
                      }}
                    >
                      {pkg.name}
                    </Text>
                    <SMSBadge
                      label={pkg.status}
                      variant={pkg.status === 'active' ? 'success' : 'warning'}
                      size="sm"
                    />
                  </View>

                  <View style={styles.priceRow}>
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
                    {(pkg.metrics?.catalogValueAmount ?? 0) >
                    pkg.packagePriceAmount ? (
                      <Text
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: theme.typography.fontSizes.xs,
                          textDecorationLine: 'line-through',
                        }}
                      >
                        {formatCurrency(pkg.metrics?.catalogValueAmount)}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </View>

              <PackageSavingsBadge metrics={pkg.metrics} />

              <View style={styles.metaStrip}>
                <View style={styles.metaChip}>
                  <Layers size={12} color={theme.colors.primary} />
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                    {pkg.usageLimitType === 'unlimited_within_validity'
                      ? 'Unlimited within validity'
                      : `${pkg.metrics?.totalSessionsIncluded ?? 0} Fixed Sessions`}
                  </Text>
                </View>
                <View style={styles.metaChip}>
                  <Calendar size={12} color={theme.colors.primary} />
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                    {pkg.validityType === 'fixed_date'
                      ? `Until ${pkg.fixedExpiryDate}`
                      : `${pkg.validityDays}d validity`}
                  </Text>
                </View>
                <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                  • {pkg.purchaseSummary?.active ?? 0} Active Sales
                </Text>
              </View>

              {canSell && pkg.status === 'active' ? (
                <SMSButton
                  testID="package-detail-sell-btn"
                  title="Sell Package"
                  variant="primary"
                  leftIcon={
                    <ShoppingBag size={15} color={theme.colors.onPrimary} />
                  }
                  onPress={() => setShowSellModal(true)}
                />
              ) : null}
            </SMSCard>

            {/* Mismatch Warnings */}
            {(pkg.mismatchWarnings ?? []).length > 0 ? (
              <View
                testID="package-mismatch-warnings"
                style={[
                  styles.warningBanner,
                  {
                    backgroundColor: theme.colors.warningSoft,
                    borderColor: theme.colors.warning,
                    borderRadius: theme.radius.xl,
                  },
                ]}
              >
                <View style={styles.titleRow}>
                  <AlertTriangle size={15} color={theme.colors.warning} />
                  <Text
                    style={{
                      color: theme.colors.warning,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.bold,
                      flex: 1,
                    }}
                  >
                    Service Availability Mismatch Across{' '}
                    {pkg.mismatchWarnings!.length} Branch(es)
                  </Text>
                </View>
                {pkg.mismatchWarnings!.map((warn) => (
                  <Text
                    key={warn.branchId}
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: 11,
                      lineHeight: 16,
                    }}
                  >
                    <Text style={{ fontWeight: '700' }}>{warn.branchName}: </Text>
                    {warn.missingServices
                      .map(
                        (m) =>
                          `${m.serviceName} (${m.reason.replace(/_/g, ' ')})`,
                      )
                      .join(', ')}
                  </Text>
                ))}
                <SMSButton
                  title="Open Service Management"
                  variant="outline"
                  size="sm"
                  rightIcon={
                    <ExternalLink size={12} color={theme.colors.primary} />
                  }
                  onPress={() => router.push('/(staff)/services' as never)}
                />
              </View>
            ) : null}

            {/* Tabs */}
            <SMSTabs<PackageDetailTabKey>
              testID="package-detail-tabs"
              scrollable
              items={tabs}
              activeKey={activeTab}
              onChange={setActiveTab}
            />

            {/* Tab 1: Composition */}
            {activeTab === 'overview' ? (
              <SMSCard
                testID="package-composition-tab"
                variant="elevated"
                style={styles.card}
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
                      Included Services & Catalog Value
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontSize: 11,
                        marginTop: 2,
                      }}
                    >
                      Changes apply to future sales only; existing purchases keep snapshot balances.
                    </Text>
                  </View>
                  {canEdit && !editingComposition ? (
                    <SMSButton
                      testID="package-edit-composition-btn"
                      title="Edit"
                      variant="outline"
                      size="sm"
                      leftIcon={<Pencil size={12} color={theme.colors.primary} />}
                      onPress={handleStartEditComposition}
                    />
                  ) : null}
                </View>

                {!editingComposition ? (
                  <View style={styles.itemsList}>
                    {(pkg.items || []).map((item) => {
                      const unit = item.service?.basePriceAmount ?? 0;
                      const qty =
                        pkg.usageLimitType === 'fixed_count'
                          ? item.quantityIncluded ?? 1
                          : 1;
                      return (
                        <View
                          key={item.id}
                          style={[
                            styles.itemCard,
                            {
                              backgroundColor: theme.colors.background,
                              borderColor: theme.colors.border,
                              borderRadius: theme.radius.lg,
                            },
                          ]}
                        >
                          <View style={styles.rowBetween}>
                            <View style={styles.flex1}>
                              <Text
                                style={{
                                  color: theme.colors.textPrimary,
                                  fontSize: theme.typography.fontSizes.sm,
                                  fontWeight: theme.typography.fontWeights.bold,
                                }}
                              >
                                {item.service?.name}
                              </Text>
                              <Text
                                style={{
                                  color: theme.colors.primary,
                                  fontSize: 11,
                                  fontWeight: '600',
                                }}
                              >
                                {item.service?.categoryName || 'Uncategorized'} •{' '}
                                {formatDurationMinutes(
                                  item.service?.baseDurationMinutes,
                                )}
                              </Text>
                            </View>

                            <View style={styles.rightMeta}>
                              <Text
                                style={{
                                  color: theme.colors.textPrimary,
                                  fontSize: theme.typography.fontSizes.xs,
                                  fontWeight: '700',
                                  fontFamily: 'monospace',
                                }}
                              >
                                {formatCurrency(Number(unit) * Number(qty))}
                              </Text>
                              <Text
                                style={{
                                  color: theme.colors.textMuted,
                                  fontSize: 10,
                                }}
                              >
                                {item.quantityIncluded ?? 'Unlimited'} ×{' '}
                                {formatCurrency(unit)}
                              </Text>
                            </View>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <View style={styles.editCompStack}>
                    <View style={styles.addRow}>
                      <View style={styles.flex1}>
                        <SMSDropdown
                          testID="package-comp-add-select"
                          label="Add Active Service"
                          searchable
                          placeholder="Select an active service..."
                          options={availableAddServiceOptions}
                          value={serviceToAdd}
                          onChange={setServiceToAdd}
                        />
                      </View>
                      <SMSButton
                        testID="package-comp-add-btn"
                        title="Add"
                        variant="secondary"
                        size="sm"
                        disabled={!serviceToAdd}
                        leftIcon={<Plus size={14} color={theme.colors.primary} />}
                        onPress={() => {
                          const svc = catalogServices.find(
                            (s) => s.id === serviceToAdd,
                          );
                          if (!svc) return;
                          setDraftItems((prev) => [
                            ...prev,
                            {
                              serviceId: svc.id,
                              serviceName: svc.name,
                              basePriceAmount: Number(svc.basePriceAmount),
                              quantityIncluded:
                                pkg.usageLimitType === 'fixed_count'
                                  ? '1'
                                  : null,
                            },
                          ]);
                          setServiceToAdd('');
                        }}
                      />
                    </View>

                    <View style={styles.itemsList}>
                      {draftItems.map((item) => (
                        <View
                          key={item.serviceId}
                          style={[
                            styles.editCompRow,
                            {
                              backgroundColor: theme.colors.background,
                              borderColor: theme.colors.border,
                              borderRadius: theme.radius.lg,
                            },
                          ]}
                        >
                          <View style={styles.flex1}>
                            <Text
                              style={{
                                color: theme.colors.textPrimary,
                                fontSize: theme.typography.fontSizes.xs,
                                fontWeight: theme.typography.fontWeights.bold,
                              }}
                            >
                              {item.serviceName}
                            </Text>
                            <Text
                              style={{
                                color: theme.colors.textMuted,
                                fontSize: 10,
                              }}
                            >
                              {formatCurrency(item.basePriceAmount)} per session
                            </Text>
                          </View>

                          {pkg.usageLimitType === 'fixed_count' ? (
                            <View style={styles.qtyWrap}>
                              <SMSInput
                                testID={`package-comp-qty-${item.serviceId}`}
                                keyboardType="number-pad"
                                maxLength={4}
                                value={String(item.quantityIncluded ?? '')}
                                onChangeText={(raw) => {
                                  const val = sanitizeIntegerInput(raw);
                                  setDraftItems((prev) =>
                                    prev.map((x) =>
                                      x.serviceId === item.serviceId
                                        ? { ...x, quantityIncluded: val }
                                        : x,
                                    ),
                                  );
                                }}
                              />
                            </View>
                          ) : (
                            <SMSBadge
                              label="Unlimited"
                              variant="primary"
                              size="sm"
                            />
                          )}

                          <SMSIconButton
                            accessibilityLabel="Remove service"
                            variant="outline"
                            disabled={draftItems.length <= 1}
                            onPress={() =>
                              setDraftItems((prev) =>
                                prev.filter(
                                  (x) => x.serviceId !== item.serviceId,
                                ),
                              )
                            }
                            icon={<Trash2 size={14} color={theme.colors.danger} />}
                          />
                        </View>
                      ))}
                    </View>

                    <View style={styles.actionRow}>
                      <SMSButton
                        title="Cancel"
                        variant="outline"
                        onPress={() => setEditingComposition(false)}
                        style={styles.flex1}
                      />
                      <SMSButton
                        testID="package-comp-save-btn"
                        title="Save Composition"
                        variant="primary"
                        loading={mutations.replaceComposition.isPending}
                        onPress={() => void handleSaveComposition()}
                        style={styles.flex1}
                      />
                    </View>
                  </View>
                )}
              </SMSCard>
            ) : null}

            {/* Tab 2: Branch Availability */}
            {activeTab === 'branches' ? (
              <SMSCard
                testID="package-branches-tab"
                variant="elevated"
                style={styles.card}
              >
                <View>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.md,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    Branch Availability Rules
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: 11,
                      marginTop: 2,
                    }}
                  >
                    Branch Managers can configure assigned branches; Owners control organization-wide visibility.
                  </Text>
                </View>

                {isOwner && canBranchAvail ? (
                  <View
                    style={[
                      styles.toggleBox,
                      {
                        backgroundColor: theme.colors.background,
                        borderColor: theme.colors.border,
                        borderRadius: theme.radius.lg,
                      },
                    ]}
                  >
                    <SMSSwitch
                      testID="package-detail-everywhere-switch"
                      label="All Active Branches"
                      value={draftEverywhere}
                      onValueChange={setDraftEverywhereOverride}
                    />
                  </View>
                ) : null}

                <View style={styles.itemsList}>
                  {draftBranches.map((b) => {
                    const warning = (pkg.mismatchWarnings || []).find(
                      (w) => w.branchId === b.branchId,
                    );
                    const enabled = draftEverywhere ? true : b.isAvailable;

                    return (
                      <View
                        key={b.branchId}
                        testID={`package-branch-row-${b.branchId}`}
                        style={[
                          styles.branchCard,
                          {
                            backgroundColor:
                              warning && enabled
                                ? theme.colors.warningSoft
                                : theme.colors.background,
                            borderColor:
                              warning && enabled
                                ? theme.colors.warning
                                : theme.colors.border,
                            borderRadius: theme.radius.lg,
                          },
                        ]}
                      >
                        <SMSSwitch
                          testID={`package-branch-switch-${b.branchId}`}
                          label={b.branchName}
                          description={
                            warning && enabled
                              ? `Missing: ${warning.missingServices.map((m) => m.serviceName).join(', ')}`
                              : undefined
                          }
                          value={enabled}
                          disabled={!canBranchAvail || (draftEverywhere && isOwner)}
                          onValueChange={(val) => {
                            const base = draftBranchesOverride ?? draftBranches;
                            setDraftBranchesOverride(
                              base.map((x) =>
                                x.branchId === b.branchId
                                  ? { ...x, isAvailable: val }
                                  : x,
                              ),
                            );
                          }}
                        />
                      </View>
                    );
                  })}
                </View>

                {canBranchAvail ? (
                  <SMSButton
                    testID="package-branch-save-btn"
                    title="Save Branch Availability"
                    variant="primary"
                    loading={mutations.updateBranchAvailability.isPending}
                    onPress={() => void handleSaveBranchAvailability()}
                  />
                ) : null}
              </SMSCard>
            ) : null}

            {/* Tab 3: Customer Purchases */}
            {activeTab === 'purchases' && canViewPurchases ? (
              <SMSCard
                testID="package-purchases-tab"
                variant="elevated"
                style={styles.card}
              >
                <View style={styles.rowBetween}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.md,
                      fontWeight: theme.typography.fontWeights.bold,
                      flex: 1,
                    }}
                  >
                    Customer Purchases ({purchases.length})
                  </Text>
                  <SMSButton
                    title="Full Console"
                    variant="outline"
                    size="sm"
                    onPress={() =>
                      router.push('/(staff)/service-packages/purchases' as never)
                    }
                  />
                </View>

                {purchasesQuery.isLoading ? (
                  <SMSLoading label="Loading purchases..." />
                ) : purchases.length === 0 ? (
                  <SMSEmptyState
                    icon={<Users size={24} color={theme.colors.textMuted} />}
                    title="No purchases yet"
                    description="No customers have purchased this package yet."
                  />
                ) : (
                  <View style={styles.itemsList}>
                    {purchases.map((p) => {
                      const statusMeta = getPurchaseStatusMeta(p.status);
                      return (
                        <View
                          key={p.id}
                          style={[
                            styles.purchaseRowCard,
                            {
                              backgroundColor: theme.colors.background,
                              borderColor: theme.colors.border,
                              borderRadius: theme.radius.lg,
                            },
                          ]}
                        >
                          <View style={styles.rowBetween}>
                            <View style={styles.flex1}>
                              <Text
                                style={{
                                  color: theme.colors.textPrimary,
                                  fontSize: theme.typography.fontSizes.sm,
                                  fontWeight: theme.typography.fontWeights.bold,
                                }}
                              >
                                {p.customer?.fullName}
                              </Text>
                              <Text
                                style={{
                                  color: theme.colors.textMuted,
                                  fontSize: 11,
                                }}
                              >
                                {p.branch?.name} • {p.purchaseDate} →{' '}
                                {p.expiryDate}
                              </Text>
                            </View>
                            <SMSBadge
                              label={statusMeta.label}
                              variant={statusMeta.variant}
                              size="sm"
                            />
                          </View>

                          <View style={styles.rowBetween}>
                            <Text
                              style={{
                                color: theme.colors.textPrimary,
                                fontSize: theme.typography.fontSizes.xs,
                                fontWeight: '700',
                                fontFamily: 'monospace',
                              }}
                            >
                              {formatCurrency(p.pricePaidAmount)}
                            </Text>
                            <SMSButton
                              testID={`package-purchase-ledger-${p.id}`}
                              title="Ledger & Redeem"
                              variant="outline"
                              size="sm"
                              onPress={() => setSelectedPurchaseId(p.id)}
                            />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </SMSCard>
            ) : null}
          </View>
        )}

        <PackageEditModal
          visible={showEditModal}
          packageId={pkg?.id ?? null}
          onClose={() => setShowEditModal(false)}
          onUpdated={() => void detailQuery.refetch()}
        />

        <SellPackageModal
          visible={showSellModal}
          pkg={pkg ?? null}
          onClose={() => setShowSellModal(false)}
          onSold={() => {
            void detailQuery.refetch();
            void purchasesQuery.refetch();
          }}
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
          onRedeemed={() => {
            void detailQuery.refetch();
            void purchasesQuery.refetch();
          }}
        />
      </SMSScreen>
    </ExcludeSuperAdminPackageGate>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14 },
  card: { gap: 12 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumbBox: {
    width: 56,
    height: 56,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex1: { flex: 1 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 4,
  },
  metaStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  warningBanner: { padding: 14, borderWidth: 1, gap: 8 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemsList: { gap: 10 },
  itemCard: { padding: 12, borderWidth: 1 },
  rightMeta: { alignItems: 'flex-end' },
  editCompStack: { gap: 12 },
  addRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  editCompRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderWidth: 1,
  },
  qtyWrap: { width: 68 },
  actionRow: { flexDirection: 'row', gap: 10 },
  toggleBox: { padding: 12, borderWidth: 1 },
  branchCard: { padding: 12, borderWidth: 1 },
  purchaseRowCard: { padding: 12, borderWidth: 1, gap: 8 },
});
