import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  Building2,
  Info,
  PackageCheck,
  RefreshCw,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, useToast } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS, hasRole } from '@/lib/permissions';
import { normalizeApiError } from '@/lib/api/errors';
import { useAuthStore } from '@/store/authStore';
import type { AuthenticatedUser } from '@/types';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard, SMSSwitch } from '@/components/ui';
import {
  useAddonBranchAvailabilityQuery,
  useAddonMutations,
} from '../../hooks/useAddons';
import type { AddonDetailRecord } from '../../types';

export interface AddonBranchAvailabilityTabProps {
  addon: AddonDetailRecord;
  canManageBranches?: boolean;
  canEditAddon?: boolean;
}

export function AddonBranchAvailabilityTab({
  addon,
  canManageBranches = false,
  canEditAddon = false,
}: AddonBranchAvailabilityTabProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const { selectedBranch, branches: orgBranches } = useBranch();
  const user = useAuthStore((s) => s.user);
  const currentBranch = selectedBranch ?? orgBranches[0] ?? null;

  const isOwner = hasRole(user, [OFFICIAL_ROLE_SLUGS.OWNER]);

  const { data, isLoading, isError, error, refetch } =
    useAddonBranchAvailabilityQuery(addon.id);
  const mutations = useAddonMutations();

  const [everywhereOverride, setEverywhereOverride] = useState<boolean | null>(
    null,
  );
  const [branchOverrides, setBranchOverrides] = useState<
    Record<string, { isAvailable?: boolean; autoSyncWithStock?: boolean }>
  >({});

  const allowedBranchIds = useMemo(() => {
    const ext = user as (AuthenticatedUser & {
      allowedBranchIds?: string[];
    }) | null;
    if (Array.isArray(ext?.allowedBranchIds) && ext.allowedBranchIds.length > 0) {
      return ext.allowedBranchIds;
    }
    const permEntry = user?.effectivePermissions?.find(
      (p) => p.permissionKey === 'addons.branch_availability',
    );
    if (
      permEntry &&
      !permEntry.isAllBranches &&
      Array.isArray(permEntry.allowedBranchIds)
    ) {
      return permEntry.allowedBranchIds;
    }
    return [] as string[];
  }, [user]);

  const isBranchEditable = (branchId: string): boolean => {
    if (!canManageBranches) return false;
    if (isOwner || allowedBranchIds.length === 0) return true;
    return allowedBranchIds.includes(branchId);
  };

  if (isLoading) {
    return <SMSLoading label="Loading branch availability..." />;
  }

  if (isError) {
    return (
      <SMSErrorState
        message={
          normalizeApiError(error).message ||
          'Unable to load branch availability.'
        }
        retryLabel="Retry"
        onRetry={() => void refetch()}
      />
    );
  }

  const availableEverywhere =
    everywhereOverride !== null
      ? everywhereOverride
      : Boolean(data?.availableEverywhere);

  const branchRules = (data?.branches || []).map((b) => {
    const ov = branchOverrides[b.branchId];
    return {
      ...b,
      isAvailable:
        ov?.isAvailable !== undefined ? ov.isAvailable : Boolean(b.isAvailable),
      autoSyncWithStock:
        ov?.autoSyncWithStock !== undefined
          ? ov.autoSyncWithStock
          : Boolean(b.autoSyncWithStock),
    };
  });

  const isStockSyncApplicable = Boolean(data?.isStockSyncApplicable);
  const inventoryAvailable = Boolean(data?.inventoryIntegrationAvailable);

  const enabledCount = branchRules.filter((b) => b.isAvailable).length;
  const allDeselectedWhileActive =
    !availableEverywhere &&
    enabledCount === 0 &&
    addon.status === 'active' &&
    branchRules.length > 0;

  const currentBranchEffective =
    currentBranch &&
    (availableEverywhere ||
      Boolean(
        branchRules.find((b) => b.branchId === currentBranch.id)
          ?.effectiveAvailable,
      ));

  const handleToggleEverywhere = (val: boolean) => {
    if (!isOwner) return;
    setEverywhereOverride(val);
    if (val) {
      const next: Record<
        string,
        { isAvailable?: boolean; autoSyncWithStock?: boolean }
      > = {};
      for (const b of data?.branches || []) {
        next[b.branchId] = {
          ...(branchOverrides[b.branchId] || {}),
          isAvailable: true,
        };
      }
      setBranchOverrides(next);
    }
  };

  const handleToggleBranch = (branchId: string, nextVal: boolean) => {
    setBranchOverrides((prev) => ({
      ...prev,
      [branchId]: {
        ...(prev[branchId] || {}),
        isAvailable: nextVal,
      },
    }));
  };

  const handleToggleAutoSync = (branchId: string, nextVal: boolean) => {
    setBranchOverrides((prev) => ({
      ...prev,
      [branchId]: {
        ...(prev[branchId] || {}),
        autoSyncWithStock: nextVal,
      },
    }));
  };

  const handleSave = async () => {
    if (allDeselectedWhileActive) {
      showToast({
        message:
          'An active add-on must remain available at least at one active branch. Set the add-on INACTIVE instead.',
        variant: 'error',
      });
      return;
    }

    const editableRules = branchRules
      .filter((b) => isBranchEditable(b.branchId))
      .map((b) => ({
        branchId: b.branchId,
        isAvailable: b.isAvailable,
        ...(isStockSyncApplicable
          ? { autoSyncWithStock: b.autoSyncWithStock }
          : {}),
      }));

    try {
      await mutations.updateBranchAvailability.mutateAsync({
        addonId: addon.id,
        payload: {
          ...(isOwner ? { availableEverywhere } : {}),
          ...(!availableEverywhere || !isOwner
            ? { branches: editableRules }
            : {}),
        },
      });
      setEverywhereOverride(null);
      setBranchOverrides({});
    } catch {
      // Handled by mutation toast
    }
  };

  return (
    <View testID="addon-branch-availability-tab" style={styles.stack}>
      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.headerTop}>
          <View style={styles.flex1}>
            <Text
              style={{
                color: theme.colors.primary,
                fontSize: 11,
                fontWeight: '700',
                textTransform: 'uppercase',
              }}
            >
              Branch Scoping & Stock Sync
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
                marginTop: 2,
              }}
            >
              Branch Availability
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                marginTop: 2,
                lineHeight: 17,
              }}
            >
              By default, add-ons are available at all active branches unless
              explicitly restricted.
            </Text>
          </View>

          {currentBranch ? (
            <SMSBadge
              label={`${currentBranch.name}: ${
                currentBranchEffective ? 'Available' : 'Unavailable'
              }`}
              variant={currentBranchEffective ? 'success' : 'warning'}
              showDot
              size="sm"
            />
          ) : null}
        </View>

        {!isOwner && canManageBranches ? (
          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Info size={15} color={theme.colors.primary} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 17,
              }}
            >
              As a Branch Manager, you can enable or disable availability and
              stock sync only for your assigned branch(es). Organization-wide
              visibility is managed by the Owner.
            </Text>
          </View>
        ) : null}

        {isStockSyncApplicable && !inventoryAvailable ? (
          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: theme.colors.warningSoft,
                borderColor: theme.colors.warning,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Info size={15} color={theme.colors.warning} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 17,
              }}
            >
              Module 26 Inventory Management is not yet connected in this
              environment. You can pre-configure auto-sync preferences, and live
              branch stock levels will populate once Module 26 is enabled.
            </Text>
          </View>
        ) : null}
      </SMSCard>

      {allDeselectedWhileActive ? (
        <View
          testID="addon-branches-deselected-warning"
          style={[
            styles.dangerBanner,
            {
              backgroundColor: theme.colors.dangerSoft,
              borderColor: theme.colors.danger,
              borderRadius: theme.radius.xl,
            },
          ]}
        >
          <View style={styles.dangerTop}>
            <AlertTriangle size={18} color={theme.colors.danger} />
            <View style={styles.flex1}>
              <Text
                style={{
                  color: theme.colors.danger,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                All Branches Deselected
              </Text>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  marginTop: 2,
                  lineHeight: 17,
                }}
              >
                Removing all branches does not make this add-on universally
                available—it blocks saving while the add-on is Active. Keep at
                least one branch enabled or set the add-on Inactive instead.
              </Text>
            </View>
          </View>
          {canEditAddon ? (
            <SMSButton
              testID="addon-branch-set-inactive-btn"
              title="Set Inactive Instead"
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw size={14} color={theme.colors.primary} />}
              loading={mutations.updateAddonStatus.isPending}
              onPress={() =>
                mutations.updateAddonStatus.mutate({
                  id: addon.id,
                  status: 'inactive',
                })
              }
            />
          ) : null}
        </View>
      ) : null}

      <SMSCard variant="elevated" style={styles.card}>
        {isOwner ? (
          <View
            style={[
              styles.everywhereCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <SMSSwitch
              testID="addon-available-everywhere-switch"
              label="Available Everywhere (All Active Branches)"
              description="Offer this add-on at all current and future organization branches without branch restrictions"
              value={availableEverywhere}
              disabled={!canManageBranches}
              onValueChange={handleToggleEverywhere}
            />
          </View>
        ) : null}

        {!availableEverywhere || !isOwner ? (
          <View style={styles.branchListWrap}>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 11,
                fontWeight: '700',
                textTransform: 'uppercase',
              }}
            >
              Branch Controls ({enabledCount} of {branchRules.length} enabled)
            </Text>

            {branchRules.length === 0 ? (
              <SMSEmptyState
                icon={<Building2 size={28} color={theme.colors.primary} />}
                title="No Active Branches Found"
                description="Create and activate a branch first to configure branch-level availability."
              />
            ) : (
              branchRules.map((branch) => {
                const editable = isBranchEditable(branch.branchId);
                return (
                  <View
                    key={branch.branchId}
                    testID={`addon-branch-card-${branch.branchId}`}
                    style={[
                      styles.branchCard,
                      {
                        backgroundColor: theme.colors.surface,
                        borderColor: theme.colors.borderSubtle,
                        borderRadius: theme.radius.lg,
                        opacity: branch.isAvailable ? 1 : 0.8,
                      },
                    ]}
                  >
                    <View style={styles.branchTitleRow}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.sm,
                          fontWeight: theme.typography.fontWeights.bold,
                        }}
                      >
                        {branch.branchName}
                      </Text>
                      <SMSBadge
                        label={branch.branchCode}
                        variant="neutral"
                        size="sm"
                      />
                      {branch.branchId === currentBranch?.id ? (
                        <SMSBadge
                          label="Current Branch"
                          variant="primary"
                          size="sm"
                        />
                      ) : null}
                      {branch.outOfStockWarning ? (
                        <SMSBadge
                          label="Out of stock at this branch"
                          variant="warning"
                          size="sm"
                        />
                      ) : null}
                      {branch.hiddenDueToZeroStock ? (
                        <SMSBadge
                          label="Hidden at checkout (0 stock)"
                          variant="danger"
                          size="sm"
                        />
                      ) : null}
                    </View>

                    {isStockSyncApplicable ? (
                      <View style={styles.stockRow}>
                        <PackageCheck size={14} color={theme.colors.primary} />
                        {branch.stockStatus?.available ? (
                          <Text
                            style={{
                              color: theme.colors.textSecondary,
                              fontSize: theme.typography.fontSizes.xs,
                            }}
                          >
                            Stock on hand:{' '}
                            <Text
                              style={{
                                color: theme.colors.textPrimary,
                                fontWeight: '700',
                              }}
                            >
                              {branch.stockStatus.stockQuantity}
                            </Text>
                          </Text>
                        ) : (
                          <Text
                            style={{
                              flex: 1,
                              color: theme.colors.textMuted,
                              fontSize: theme.typography.fontSizes.xs,
                            }}
                          >
                            {branch.stockStatus?.reason ||
                              'Stock telemetry pending Module 26'}
                          </Text>
                        )}
                      </View>
                    ) : null}

                    <View style={styles.switchesStack}>
                      {isStockSyncApplicable ? (
                        <SMSSwitch
                          testID={`addon-branch-autosync-${branch.branchId}`}
                          label="Auto-sync with stock"
                          value={branch.autoSyncWithStock}
                          disabled={!editable}
                          onValueChange={(val) =>
                            handleToggleAutoSync(branch.branchId, val)
                          }
                        />
                      ) : null}

                      <SMSSwitch
                        testID={`addon-branch-switch-${branch.branchId}`}
                        label={branch.isAvailable ? 'Available' : 'Disabled'}
                        value={branch.isAvailable}
                        disabled={!editable}
                        onValueChange={(val) =>
                          handleToggleBranch(branch.branchId, val)
                        }
                      />
                    </View>
                  </View>
                );
              })
            )}
          </View>
        ) : null}

        {canManageBranches ? (
          <SMSButton
            testID="addon-branch-save-btn"
            title="Save Branch Availability"
            variant="primary"
            loading={mutations.updateBranchAvailability.isPending}
            disabled={allDeselectedWhileActive}
            onPress={() => void handleSave()}
            fullWidth
          />
        ) : null}
      </SMSCard>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  card: { gap: 12 },
  flex1: { flex: 1 },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  dangerBanner: {
    padding: 12,
    borderWidth: 1,
    gap: 10,
  },
  dangerTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  everywhereCard: { padding: 12, borderWidth: 1 },
  branchListWrap: { gap: 10 },
  branchCard: { padding: 12, borderWidth: 1, gap: 10 },
  branchTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  stockRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  switchesStack: { gap: 8 },
});
