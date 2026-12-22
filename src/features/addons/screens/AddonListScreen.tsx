import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Clock,
  Eye,
  Globe,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, usePermission } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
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
import {
  DEFAULT_ADDON_PAGE_LIMIT,
  useAddonMutations,
  useInfiniteAddonsQuery,
} from '../hooks/useAddons';
import {
  ADDON_ALLOWED_ROLES,
  ExcludeSuperAdminAddonGate,
} from '../components/ExcludeSuperAdminAddonGate';
import { AddonActionSheet } from '../components/AddonActionSheet';
import { AddonTypeSelectModal } from '../components/AddonTypeSelectModal';
import { AddonFormModal } from '../components/AddonFormModal';
import type {
  AddonRecord,
  AddonStatus,
  AddonType,
  CreateAddonPayload,
  UpdateAddonPayload,
} from '../types';
import {
  formatCurrency,
  formatDurationMinutes,
} from '../utils/addonValidation';

function AddonBannerThumb({
  uri,
  name,
  isService,
}: {
  uri?: string | null;
  name: string;
  isService: boolean;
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
      {isService ? (
        <Sparkles size={30} color={theme.colors.primary} />
      ) : (
        <Package size={30} color={theme.colors.primary} />
      )}
    </View>
  );
}

const TYPE_FILTER_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'service_addon', label: 'Service Add-ons' },
  { value: 'product_addon', label: 'Product Add-ons' },
] as const;

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
] as const;

export function AddonListScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { can, isSuperAdmin } = usePermission();
  const { selectedBranch, branches } = useBranch();
  const activeBranch = selectedBranch ?? branches[0] ?? null;

  const canCreate = can('addons.create');
  const canEdit = can('addons.edit');
  const canDelete = can('addons.delete');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<AddonType | ''>('');
  const [statusFilter, setStatusFilter] = useState<AddonStatus | ''>('');

  const [showTypeSelect, setShowTypeSelect] = useState(false);
  const [selectedCreateType, setSelectedCreateType] =
    useState<AddonType | null>(null);
  const [editingAddon, setEditingAddon] = useState<AddonRecord | null>(null);
  const [actionTarget, setActionTarget] = useState<AddonRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AddonRecord | null>(null);
  const [deactivateSuggestionTarget, setDeactivateSuggestionTarget] =
    useState<AddonRecord | null>(null);
  const [pendingStatusIds, setPendingStatusIds] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const addonsQuery = useInfiniteAddonsQuery({
    limit: DEFAULT_ADDON_PAGE_LIMIT,
    search: debouncedSearch,
    addonType: typeFilter,
    status: statusFilter,
    branchId: activeBranch?.id || undefined,
    enabled: !isSuperAdmin && can('addons.view'),
  });

  const mutations = useAddonMutations();

  const addons = useMemo(
    () => addonsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [addonsQuery.data],
  );
  const totalCount = addonsQuery.data?.pages[0]?.total ?? addons.length;
  const hasFilters = Boolean(searchInput || typeFilter || statusFilter);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setTypeFilter('');
    setStatusFilter('');
  };

  const handleToggleStatus = useCallback(
    async (addon: AddonRecord, nextActive: boolean) => {
      if (pendingStatusIds[addon.id]) return;
      const targetStatus: AddonStatus = nextActive ? 'active' : 'inactive';
      if (addon.status === targetStatus) return;

      setPendingStatusIds((prev) => ({ ...prev, [addon.id]: true }));
      try {
        await mutations.updateAddonStatus.mutateAsync({
          id: addon.id,
          status: targetStatus,
        });
      } finally {
        setPendingStatusIds((prev) => {
          const copy = { ...prev };
          delete copy[addon.id];
          return copy;
        });
      }
    },
    [mutations.updateAddonStatus, pendingStatusIds],
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    try {
      await mutations.deleteAddon.mutateAsync(target.id);
      setDeleteTarget(null);
    } catch (err) {
      const apiErr = normalizeApiError(err);
      if (apiErr.code === 'CANNOT_DELETE_REFERENCED_ADDON') {
        setDeleteTarget(null);
        setDeactivateSuggestionTarget(target);
      }
    }
  };

  const handleConfirmDeactivateSuggestion = async () => {
    if (!deactivateSuggestionTarget) return;
    try {
      await mutations.updateAddonStatus.mutateAsync({
        id: deactivateSuggestionTarget.id,
        status: 'inactive',
      });
      setDeactivateSuggestionTarget(null);
    } catch {
      // Handled by mutation toast
    }
  };

  const renderAddonCard = useCallback(
    (addon: AddonRecord) => {
      const isService = addon.addonType === 'service_addon';
      const isToggling = Boolean(pendingStatusIds[addon.id]);

      return (
        <SMSCard
          testID={`addon-card-${addon.id}`}
          variant="elevated"
          padded={false}
          style={styles.card}
          onPress={() => router.push(`/(staff)/addons/${addon.id}` as never)}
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
            <AddonBannerThumb
              uri={addon.imageUrl}
              name={addon.name}
              isService={isService}
            />

            <View style={styles.topBadges}>
              <View style={styles.topLeftBadges}>
                <SMSBadge
                  label={addon.status}
                  variant={addon.status === 'active' ? 'success' : 'warning'}
                  size="sm"
                />
                <SMSBadge
                  label={isService ? 'Service' : 'Product'}
                  variant={isService ? 'primary' : 'neutral'}
                  size="sm"
                />
              </View>

              <View style={styles.topRightIcons}>
                {addon.onlineBookingEnabled ? (
                  <View style={styles.iconPill}>
                    <Globe size={12} color="#10B981" />
                  </View>
                ) : null}
                {addon.hasDiscontinuedProductWarning ? (
                  <View
                    testID={`addon-warning-${addon.id}`}
                    style={styles.iconPill}
                  >
                    <AlertTriangle size={12} color="#F59E0B" />
                  </View>
                ) : null}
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
                {addon.name}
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
                /{addon.slug} ·{' '}
                {addon.isUniversalServiceMapping
                  ? 'All services'
                  : `${addon.serviceMappingsCount} service(s)`}
              </Text>
              {addon.description ? (
                <Text
                  numberOfLines={2}
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: theme.typography.fontSizes.xs,
                    lineHeight: 16,
                    marginTop: 4,
                  }}
                >
                  {addon.description}
                </Text>
              ) : null}
            </View>

            <View
              style={[
                styles.metricsRow,
                { borderTopColor: theme.colors.borderSubtle },
              ]}
            >
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.md,
                  fontWeight: theme.typography.fontWeights.bold,
                  fontFamily: 'monospace',
                }}
              >
                {formatCurrency(addon.priceAmount)}
              </Text>

              <View style={styles.metaLine}>
                {isService ? (
                  <>
                    <Clock size={12} color={theme.colors.primary} />
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: 11,
                        fontWeight: '600',
                      }}
                    >
                      {formatDurationMinutes(addon.durationMinutes)}
                    </Text>
                  </>
                ) : (
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: 11,
                      fontWeight: '600',
                    }}
                  >
                    Product Upsell
                  </Text>
                )}
              </View>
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
                  testID={`addon-status-switch-${addon.id}`}
                  value={addon.status === 'active'}
                  disabled={isToggling}
                  onValueChange={(nextVal) =>
                    void handleToggleStatus(addon, nextVal)
                  }
                />
              ) : null}
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                  fontWeight: '600',
                }}
              >
                {addon.onlineBookingEnabled ? 'Online + POS' : 'POS / Desk Only'}
              </Text>
            </View>

            <Pressable
              testID={`addon-actions-btn-${addon.id}`}
              accessibilityRole="button"
              accessibilityLabel={`Actions for ${addon.name}`}
              onPress={() => setActionTarget(addon)}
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
    [canEdit, handleToggleStatus, pendingStatusIds, router, theme],
  );

  const listHeader = (
    <View style={styles.controlsStack}>
      <SMSSearchInput
        testID="addons-search-input"
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder="Search add-ons by name, slug, or description..."
      />

      <View style={styles.filterRow}>
        <View style={styles.flex1}>
          <SMSDropdown
            testID="addons-type-filter"
            placeholder="All Types"
            options={TYPE_FILTER_OPTIONS}
            value={typeFilter}
            onChange={(val) => setTypeFilter((val || '') as AddonType | '')}
          />
        </View>

        <View style={styles.flex1}>
          <SMSDropdown
            testID="addons-status-filter"
            placeholder="All Statuses"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={(val) => setStatusFilter((val || '') as AddonStatus | '')}
          />
        </View>

        {hasFilters ? (
          <SMSIconButton
            testID="addons-reset-filters-btn"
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
    <ExcludeSuperAdminAddonGate
      title="Add-on Management"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: ADDON_ALLOWED_ROLES,
        requiredPermission: 'addons.view',
      }}
    >
      <SMSScreen
        scrollable={false}
        padded={false}
        keyboardAware
        header={
          <AppHeader
            testID="addons-header"
            title="Add-on Management"
            subtitle={
              activeBranch
                ? `${activeBranch.name} • Service extras & checkout upsells`
                : 'Service extras & retail checkout upsells'
            }
            onBackPress={() => router.back()}
            rightAction={
              canCreate ? (
                <SMSButton
                  testID="add-new-addon-btn"
                  title="Add New"
                  size="sm"
                  variant="secondary"
                  leftIcon={<Plus size={14} color={theme.colors.primary} />}
                  onPress={() => setShowTypeSelect(true)}
                />
              ) : undefined
            }
          />
        }
      >
        <SMSInfiniteList<AddonRecord>
          testID="addons-infinite-list"
          data={addons}
          totalCount={totalCount}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => renderAddonCard(item)}
          listHeader={listHeader}
          isLoading={addonsQuery.isLoading}
          isError={addonsQuery.isError}
          error={addonsQuery.error}
          isRefetching={
            addonsQuery.isRefetching && !addonsQuery.isFetchingNextPage
          }
          onRefresh={() => void addonsQuery.refetch()}
          hasNextPage={Boolean(addonsQuery.hasNextPage)}
          isFetchingNextPage={addonsQuery.isFetchingNextPage}
          isFetchNextPageError={addonsQuery.isFetchNextPageError}
          onRetryNextPage={() => void addonsQuery.fetchNextPage()}
          onLoadMore={() => {
            if (addonsQuery.hasNextPage && !addonsQuery.isFetchingNextPage) {
              void addonsQuery.fetchNextPage();
            }
          }}
          emptyTitle="No add-ons found"
          emptyDescription={
            hasFilters || activeBranch
              ? 'No add-ons match your current filters or selected branch.'
              : 'Create your first Service Add-on or Product Add-on to offer booking and checkout upsells.'
          }
          emptyActionLabel={canCreate ? 'Create First Add-on' : undefined}
          onEmptyAction={canCreate ? () => setShowTypeSelect(true) : undefined}
        />

        {/* Row Action Sheet */}
        <AddonActionSheet
          visible={Boolean(actionTarget)}
          title={actionTarget?.name ?? 'Add-on Actions'}
          subtitle={actionTarget ? `/${actionTarget.slug}` : undefined}
          items={
            actionTarget
              ? [
                  {
                    key: 'view',
                    label: 'View Details',
                    icon: <Eye size={17} color={theme.colors.primary} />,
                    onPress: () =>
                      router.push(
                        `/(staff)/addons/${actionTarget.id}` as never,
                      ),
                  },
                  ...(canEdit
                    ? [
                        {
                          key: 'edit',
                          label: 'Edit Add-on',
                          icon: (
                            <Pencil size={17} color={theme.colors.primary} />
                          ),
                          onPress: () => setEditingAddon(actionTarget),
                        },
                        {
                          key: 'toggle',
                          label:
                            actionTarget.status === 'active'
                              ? 'Deactivate'
                              : 'Activate',
                          icon: (
                            <RefreshCw size={17} color={theme.colors.warning} />
                          ),
                          onPress: () =>
                            void handleToggleStatus(
                              actionTarget,
                              actionTarget.status !== 'active',
                            ),
                        },
                      ]
                    : []),
                  ...(canDelete
                    ? [
                        {
                          key: 'delete',
                          label: 'Delete Add-on',
                          icon: (
                            <Trash2 size={17} color={theme.colors.danger} />
                          ),
                          danger: true,
                          onPress: () => setDeleteTarget(actionTarget),
                        },
                      ]
                    : []),
                ]
              : []
          }
          onClose={() => setActionTarget(null)}
        />

        {/* Type Selection Modal */}
        <AddonTypeSelectModal
          visible={showTypeSelect}
          onClose={() => setShowTypeSelect(false)}
          onSelectType={(type) => {
            setShowTypeSelect(false);
            setSelectedCreateType(type);
          }}
        />

        {/* Create Add-on Modal */}
        <AddonFormModal
          visible={Boolean(selectedCreateType)}
          onClose={() => setSelectedCreateType(null)}
          addonType={selectedCreateType || 'service_addon'}
          isLoading={mutations.createAddon.isPending}
          onSubmit={async (payload) => {
            await mutations.createAddon.mutateAsync(
              payload as CreateAddonPayload,
            );
            setSelectedCreateType(null);
          }}
        />

        {/* Edit Add-on Modal */}
        <AddonFormModal
          visible={Boolean(editingAddon)}
          onClose={() => setEditingAddon(null)}
          initialData={editingAddon}
          isLoading={mutations.updateAddon.isPending}
          onSubmit={async (payload) => {
            if (!editingAddon) return;
            await mutations.updateAddon.mutateAsync({
              id: editingAddon.id,
              payload: payload as UpdateAddonPayload,
            });
            setEditingAddon(null);
          }}
        />

        {/* Delete Confirmation */}
        <SMSConfirmationDialog
          testID="addon-delete-dialog"
          visible={Boolean(deleteTarget)}
          destructive
          loading={mutations.deleteAddon.isPending}
          title="Delete Add-on"
          message={`Delete "${deleteTarget?.name}"? Deletion is permitted only if no historical appointments or invoice line items reference this add-on.`}
          confirmLabel="Delete Add-on"
          onConfirm={() => void handleConfirmDelete()}
          onCancel={() => setDeleteTarget(null)}
        />

        {/* Offer Deactivation when Referenced by Historical Transactions */}
        <SMSConfirmationDialog
          testID="addon-referenced-deactivate-dialog"
          visible={Boolean(deactivateSuggestionTarget)}
          loading={mutations.updateAddonStatus.isPending}
          title="Add-on Referenced by Transactions"
          message={`"${deactivateSuggestionTarget?.name}" is referenced by existing appointments or invoice line items and cannot be deleted. Would you like to set its status to INACTIVE instead?`}
          confirmLabel="Set Inactive"
          onConfirm={() => void handleConfirmDeactivateSuggestion()}
          onCancel={() => setDeactivateSuggestionTarget(null)}
        />
      </SMSScreen>
    </ExcludeSuperAdminAddonGate>
  );
}

const styles = StyleSheet.create({
  controlsStack: { gap: 10 },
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
  topLeftBadges: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  topRightIcons: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconPill: {
    backgroundColor: 'rgba(0,0,0,0.68)',
    borderRadius: 999,
    padding: 5,
  },
  cardBody: { padding: 14, gap: 10 },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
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
