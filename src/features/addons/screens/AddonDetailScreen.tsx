import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Clock,
  Package,
  Pencil,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { useResolvedImageSource } from '@/lib/media/mediaService';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSTabs,
} from '@/components/ui';
import { useAddonDetailQuery, useAddonMutations } from '../hooks/useAddons';
import {
  ADDON_ALLOWED_ROLES,
  ExcludeSuperAdminAddonGate,
} from '../components/ExcludeSuperAdminAddonGate';
import { AddonFormModal } from '../components/AddonFormModal';
import { AddonOverviewTab } from '../components/tabs/AddonOverviewTab';
import { CompatibleServicesTab } from '../components/tabs/CompatibleServicesTab';
import { AddonBranchAvailabilityTab } from '../components/tabs/AddonBranchAvailabilityTab';
import { AddonCommissionTab } from '../components/tabs/AddonCommissionTab';
import type { UpdateAddonPayload } from '../types';
import {
  formatCurrency,
  formatDurationMinutes,
} from '../utils/addonValidation';

type AddonDetailTabKey =
  | 'overview'
  | 'services'
  | 'availability'
  | 'commission';

export interface AddonDetailScreenProps {
  initialTab?: AddonDetailTabKey;
}

function AddonHeroThumb({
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
      ) : isService ? (
        <Sparkles size={22} color={theme.colors.primary} />
      ) : (
        <Package size={22} color={theme.colors.primary} />
      )}
    </View>
  );
}

export function AddonDetailScreen({ initialTab }: AddonDetailScreenProps) {
  const router = useRouter();
  const theme = useSmsTheme();
  const params = useLocalSearchParams<{ id?: string; tab?: string }>();
  const addonId = Array.isArray(params.id) ? params.id[0] : params.id;
  const routeTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;

  const { can, isSuperAdmin } = usePermission();
  const canEdit = can('addons.edit');
  const canDelete = can('addons.delete');
  const canManageBranches = can('addons.branch_availability');
  const canManageCommission = can('addons.commission');

  const detailQuery = useAddonDetailQuery(addonId, {
    enabled: Boolean(addonId) && !isSuperAdmin && can('addons.view'),
  });
  const addon = detailQuery.data;
  const mutations = useAddonMutations();

  const [selectedTab, setSelectedTab] = useState<AddonDetailTabKey>(
    (initialTab ||
      (routeTab as AddonDetailTabKey) ||
      'overview') as AddonDetailTabKey,
  );
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDeactivateOffer, setShowDeactivateOffer] = useState(false);

  const tabs = useMemo(
    () => [
      { key: 'overview' as const, label: 'Overview' },
      ...(canEdit
        ? [
            {
              key: 'services' as const,
              label: 'Compatible Services',
              badgeCount: addon?.serviceMappingsCount ?? 0,
            },
          ]
        : []),
      ...(canManageBranches || canEdit
        ? [{ key: 'availability' as const, label: 'Branch Availability' }]
        : []),
      ...(canManageCommission
        ? [{ key: 'commission' as const, label: 'Commission' }]
        : []),
    ],
    [
      addon?.serviceMappingsCount,
      canEdit,
      canManageBranches,
      canManageCommission,
    ],
  );

  const activeTab: AddonDetailTabKey = tabs.some((t) => t.key === selectedTab)
    ? selectedTab
    : 'overview';

  const handleConfirmDelete = async () => {
    if (!addon) return;
    try {
      await mutations.deleteAddon.mutateAsync(addon.id);
      setShowDeleteConfirm(false);
      router.replace('/(staff)/addons' as never);
    } catch (err) {
      const apiErr = normalizeApiError(err);
      if (apiErr.code === 'CANNOT_DELETE_REFERENCED_ADDON') {
        setShowDeleteConfirm(false);
        setShowDeactivateOffer(true);
      }
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!addon) return;
    try {
      await mutations.updateAddonStatus.mutateAsync({
        id: addon.id,
        status: 'inactive',
      });
      setShowDeactivateOffer(false);
    } catch {
      // Handled by mutation toast
    }
  };

  return (
    <ExcludeSuperAdminAddonGate
      title="Add-on Details"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: ADDON_ALLOWED_ROLES,
        requiredPermission: 'addons.view',
      }}
    >
      <SMSScreen
        scrollable
        keyboardAware
        header={
          <AppHeader
            testID="addon-detail-header"
            title={addon?.name ?? 'Add-on Details'}
            subtitle={addon ? `/${addon.slug}` : 'Catalog configuration'}
            onBackPress={() => router.back()}
          />
        }
      >
        {detailQuery.isLoading ? (
          <SMSLoading label="Loading add-on details..." />
        ) : detailQuery.isError || !addon ? (
          <SMSErrorState
            title="Add-on Not Found"
            message={
              normalizeApiError(detailQuery.error).message ||
              'The requested add-on could not be loaded.'
            }
            retryLabel="Retry"
            onRetry={() => void detailQuery.refetch()}
          />
        ) : (
          <View style={styles.content}>
            {/* Hero Summary Card */}
            <SMSCard variant="elevated" style={styles.heroCard}>
              <View style={styles.heroTop}>
                <AddonHeroThumb
                  uri={addon.imageUrl}
                  name={addon.name}
                  isService={addon.addonType === 'service_addon'}
                />
                <View style={styles.flex1}>
                  <View style={styles.badgeRow}>
                    <SMSBadge
                      label={
                        addon.addonType === 'service_addon'
                          ? 'Service Add-on'
                          : 'Product Add-on'
                      }
                      variant={
                        addon.addonType === 'service_addon'
                          ? 'primary'
                          : 'neutral'
                      }
                      size="sm"
                    />
                    <SMSBadge
                      label={addon.status === 'active' ? 'Active' : 'Inactive'}
                      variant={
                        addon.status === 'active' ? 'success' : 'warning'
                      }
                      size="sm"
                    />
                  </View>

                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.lg,
                      fontWeight: theme.typography.fontWeights.bold,
                      marginTop: 4,
                    }}
                  >
                    {addon.name}
                  </Text>

                  <View style={styles.metaRow}>
                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontSize: 11,
                        fontFamily: 'monospace',
                      }}
                    >
                      /{addon.slug}
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.sm,
                        fontWeight: theme.typography.fontWeights.bold,
                        fontFamily: 'monospace',
                      }}
                    >
                      {formatCurrency(addon.priceAmount)}
                    </Text>
                    {addon.addonType === 'service_addon' ? (
                      <View style={styles.durationChip}>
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
                      </View>
                    ) : null}
                  </View>
                </View>
              </View>

              {canEdit || canDelete ? (
                <View style={styles.actionBtnsRow}>
                  {canEdit ? (
                    <>
                      <SMSButton
                        testID="addon-detail-status-btn"
                        title={
                          addon.status === 'active' ? 'Deactivate' : 'Activate'
                        }
                        variant="outline"
                        size="sm"
                        leftIcon={
                          <RefreshCw size={14} color={theme.colors.primary} />
                        }
                        loading={mutations.updateAddonStatus.isPending}
                        onPress={() =>
                          mutations.updateAddonStatus.mutate({
                            id: addon.id,
                            status:
                              addon.status === 'active'
                                ? 'inactive'
                                : 'active',
                          })
                        }
                      />
                      <SMSButton
                        testID="addon-detail-edit-btn"
                        title="Edit Add-on"
                        variant="primary"
                        size="sm"
                        leftIcon={
                          <Pencil size={14} color={theme.colors.onPrimary} />
                        }
                        onPress={() => setShowEditModal(true)}
                      />
                    </>
                  ) : null}

                  {canDelete ? (
                    <SMSButton
                      testID="addon-detail-delete-btn"
                      title="Delete"
                      variant="danger"
                      size="sm"
                      leftIcon={<Trash2 size={14} color="#FFFFFF" />}
                      onPress={() => setShowDeleteConfirm(true)}
                    />
                  ) : null}
                </View>
              ) : null}
            </SMSCard>

            {/* Navigation Tabs */}
            <SMSTabs<AddonDetailTabKey>
              testID="addon-detail-tabs"
              scrollable
              items={tabs}
              activeKey={activeTab}
              onChange={setSelectedTab}
            />

            {/* Tab Content */}
            {activeTab === 'overview' ? (
              <AddonOverviewTab
                addon={addon}
                canEdit={canEdit}
                onEdit={() => setShowEditModal(true)}
              />
            ) : null}

            {activeTab === 'services' && canEdit ? (
              <CompatibleServicesTab addonId={addon.id} canEdit={canEdit} />
            ) : null}

            {activeTab === 'availability' && (canManageBranches || canEdit) ? (
              <AddonBranchAvailabilityTab
                addon={addon}
                canManageBranches={canManageBranches}
                canEditAddon={canEdit}
              />
            ) : null}

            {activeTab === 'commission' && canManageCommission ? (
              <AddonCommissionTab
                addonId={addon.id}
                canEdit={canManageCommission}
              />
            ) : null}
          </View>
        )}

        {/* Edit Add-on Modal */}
        <AddonFormModal
          visible={showEditModal}
          onClose={() => setShowEditModal(false)}
          initialData={addon ?? null}
          isLoading={mutations.updateAddon.isPending}
          onSubmit={async (payload) => {
            if (!addon) return;
            await mutations.updateAddon.mutateAsync({
              id: addon.id,
              payload: payload as UpdateAddonPayload,
            });
            setShowEditModal(false);
          }}
        />

        {/* Delete Confirmation */}
        <SMSConfirmationDialog
          testID="addon-detail-delete-dialog"
          visible={showDeleteConfirm}
          destructive
          loading={mutations.deleteAddon.isPending}
          title="Delete Add-on"
          message={`Delete "${addon?.name}"? Deletion is permitted only if zero historical appointments or invoice line items reference it.`}
          confirmLabel="Delete Add-on"
          onConfirm={() => void handleConfirmDelete()}
          onCancel={() => setShowDeleteConfirm(false)}
        />

        {/* Offer Deactivation */}
        <SMSConfirmationDialog
          testID="addon-detail-deactivate-dialog"
          visible={showDeactivateOffer}
          loading={mutations.updateAddonStatus.isPending}
          title="Add-on Referenced by Transactions"
          message={`"${addon?.name}" cannot be deleted because historical appointments or invoice line items reference it. Set its status to INACTIVE instead?`}
          confirmLabel="Set Inactive"
          onConfirm={() => void handleConfirmDeactivate()}
          onCancel={() => setShowDeactivateOffer(false)}
        />
      </SMSScreen>
    </ExcludeSuperAdminAddonGate>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14 },
  flex1: { flex: 1 },
  heroCard: { gap: 12 },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  thumbBox: {
    width: 60,
    height: 60,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  durationChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionBtnsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 4,
  },
});
