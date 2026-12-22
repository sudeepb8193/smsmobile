import { useState, type ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  ArrowUpDown,
  Eye,
  EyeOff,
  Store,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission, useToast } from '@/hooks';
import { SMSInfiniteList } from '@/components/layout';
import { SMSBadge, SMSButton, SMSCard, SMSInput } from '@/components/ui';
import { renderCategoryIcon } from '../constants/iconCatalog';
import type {
  BranchSettingsWarning,
  ServiceCategoryRecord,
  UpdateBranchSettingsPayload,
  UpdateBranchSettingsResult,
} from '../types';

export interface BranchAvailabilityTabProps {
  categories: ServiceCategoryRecord[];
  activeBranchId?: string | null;
  activeBranchName?: string | null;
  isMutating: boolean;
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  isRefetching?: boolean;
  isFetchingNextPage?: boolean;
  isFetchNextPageError?: boolean;
  hasNextPage?: boolean;
  totalCount?: number;
  listHeader?: ReactElement | null;
  onLoadMore?: () => void;
  onRefresh?: () => void;
  onRetryNextPage?: () => void;
  onUpdateBranchSettings: (params: {
    categoryId: string;
    branchId: string;
    data: UpdateBranchSettingsPayload;
  }) => Promise<UpdateBranchSettingsResult>;
}

export function BranchAvailabilityTab({
  categories,
  activeBranchId,
  activeBranchName,
  isMutating,
  isLoading = false,
  isError = false,
  error,
  isRefetching = false,
  isFetchingNextPage = false,
  isFetchNextPageError = false,
  hasNextPage = false,
  totalCount,
  listHeader = null,
  onLoadMore,
  onRefresh,
  onRetryNextPage,
  onUpdateBranchSettings,
}: BranchAvailabilityTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission();
  const { showToast } = useToast();

  const canManageBranchSettings = can('service_categories.branch_settings');

  const [impactWarning, setImpactWarning] =
    useState<BranchSettingsWarning | null>(null);
  const [editingOrderCatId, setEditingOrderCatId] = useState<string | null>(
    null,
  );
  const [orderInput, setOrderInput] = useState('');

  const resolvedBranchName = activeBranchName || 'Current Branch';

  const handleToggleVisibility = async (cat: ServiceCategoryRecord) => {
    if (!activeBranchId) {
      showToast({
        message: 'Please select an active branch first',
        variant: 'error',
      });
      return;
    }

    const nextVisible = !cat.branchSettings.isVisible;
    try {
      const res = await onUpdateBranchSettings({
        categoryId: cat.id,
        branchId: activeBranchId,
        data: { isVisible: nextVisible },
      });
      if (res?.warning) {
        setImpactWarning(res.warning);
      }
    } catch {
      // Handled by mutation toast
    }
  };

  const handleSaveOrderOverride = async (cat: ServiceCategoryRecord) => {
    if (!activeBranchId) return;
    const trimmed = orderInput.trim();
    const parsed = trimmed ? Number.parseInt(trimmed, 10) : Number.NaN;
    const branchDisplayOrder = Number.isNaN(parsed) ? null : parsed;

    try {
      await onUpdateBranchSettings({
        categoryId: cat.id,
        branchId: activeBranchId,
        data: { branchDisplayOrder },
      });
      setEditingOrderCatId(null);
    } catch {
      // Handled by mutation toast
    }
  };

  const combinedHeader = (
    <View style={styles.headerStack}>
      {listHeader}

      {/* Branch Context Header */}
      <SMSCard style={styles.headerBanner}>
        <View style={styles.bannerRow}>
          <View
            style={[
              styles.storeIconBox,
              {
                backgroundColor: theme.colors.primarySoft,
                borderColor: theme.colors.primaryBorder,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Store size={20} color={theme.colors.primary} />
          </View>
          <View style={styles.bannerContent}>
            <View style={styles.bannerTitleRow}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Branch Menu Availability
              </Text>
              <SMSBadge label={resolvedBranchName} variant="primary" size="sm" />
            </View>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                marginTop: 3,
                lineHeight: 16,
              }}
            >
              Categories are visible at all branches by default. Toggle the eye
              button to hide entire categories at {resolvedBranchName}.
            </Text>
          </View>
        </View>
      </SMSCard>

      {/* Active Staff Assignment Warning */}
      {impactWarning ? (
        <View
          testID="branch-availability-warning"
          style={[
            styles.warningBanner,
            {
              backgroundColor: theme.colors.warningSoft,
              borderColor: theme.colors.warning,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <View style={styles.warningHeader}>
            <View style={styles.warningTitleRow}>
              <AlertTriangle size={16} color={theme.colors.warning} />
              <Text
                style={{
                  color: theme.colors.warning,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Active Staff Assignment Warning
              </Text>
            </View>
            <Pressable onPress={() => setImpactWarning(null)} hitSlop={8}>
              <Text
                style={{
                  color: theme.colors.warning,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.semibold,
                }}
              >
                Dismiss
              </Text>
            </Pressable>
          </View>

          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.xs,
              lineHeight: 17,
            }}
          >
            {impactWarning.message}
          </Text>

          {impactWarning.affectedStaff?.length > 0 ? (
            <View
              style={[
                styles.affectedStaffRow,
                { borderTopColor: theme.colors.borderSubtle },
              ]}
            >
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                <Text style={{ fontWeight: theme.typography.fontWeights.bold }}>
                  Affected Stylists:{' '}
                </Text>
                {impactWarning.affectedStaff.map((s) => s.name).join(', ')}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  const renderBranchCategoryRow = ({ item: cat }: { item: ServiceCategoryRecord }) => {
    const isVisibleAtBranch = cat.branchSettings.isVisible;
    const isInherited = cat.branchSettings.isInherited;
    const hasBranchOrder =
      cat.branchSettings.branchDisplayOrder !== null &&
      cat.branchSettings.branchDisplayOrder !== undefined;
    const isEditingOrder = editingOrderCatId === cat.id;

    return (
      <SMSCard
        testID={`branch-category-row-${cat.id}`}
        style={!isVisibleAtBranch ? styles.hiddenRow : undefined}
      >
        <View style={styles.rowTop}>
          <View style={styles.rowLeft}>
            <View
              style={[
                styles.catIconBox,
                {
                  backgroundColor: isVisibleAtBranch
                    ? theme.colors.primarySoft
                    : theme.colors.surface,
                  borderColor: isVisibleAtBranch
                    ? theme.colors.primaryBorder
                    : theme.colors.border,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              {renderCategoryIcon(
                cat.iconKey,
                18,
                isVisibleAtBranch
                  ? theme.colors.primary
                  : theme.colors.textMuted,
              )}
            </View>

            <View style={styles.rowInfo}>
              <View style={styles.rowTitleWrap}>
                <Text
                  numberOfLines={1}
                  style={{
                    color: isVisibleAtBranch
                      ? theme.colors.textPrimary
                      : theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.bold,
                    textDecorationLine: isVisibleAtBranch
                      ? 'none'
                      : 'line-through',
                  }}
                >
                  {cat.name}
                </Text>
                <View
                  style={[
                    styles.slugChip,
                    {
                      backgroundColor: theme.colors.background,
                      borderColor: theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: 10,
                    }}
                  >
                    {cat.slug}
                  </Text>
                </View>
              </View>

              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                {cat.servicesCount} service
                {cat.servicesCount === 1 ? '' : 's'}
                {(cat.children?.length ?? 0) > 0
                  ? ` • ${cat.children.length} subcategories`
                  : ''}
              </Text>
            </View>
          </View>

          {canManageBranchSettings ? (
            <View style={styles.rowActions}>
              <Pressable
                testID={`branch-rank-edit-btn-${cat.id}`}
                accessibilityLabel={`Set rank override for ${cat.name}`}
                onPress={() => {
                  setEditingOrderCatId(cat.id);
                  setOrderInput(
                    hasBranchOrder
                      ? String(cat.branchSettings.branchDisplayOrder)
                      : '',
                  );
                }}
                style={[
                  styles.iconActionBtn,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <ArrowUpDown size={15} color={theme.colors.textSecondary} />
              </Pressable>

              <Pressable
                testID={`branch-visibility-toggle-${cat.id}`}
                accessibilityRole="button"
                accessibilityLabel={
                  isVisibleAtBranch
                    ? `Hide ${cat.name} at ${resolvedBranchName}`
                    : `Show ${cat.name} at ${resolvedBranchName}`
                }
                disabled={isMutating}
                onPress={() => void handleToggleVisibility(cat)}
                style={[
                  styles.iconActionBtn,
                  {
                    backgroundColor: isVisibleAtBranch
                      ? theme.colors.successSoft
                      : theme.colors.dangerSoft,
                    borderColor: isVisibleAtBranch
                      ? theme.colors.success
                      : theme.colors.danger,
                  },
                ]}
              >
                {isVisibleAtBranch ? (
                  <Eye size={16} color={theme.colors.success} />
                ) : (
                  <EyeOff size={16} color={theme.colors.danger} />
                )}
              </Pressable>
            </View>
          ) : null}
        </View>

        <View style={styles.badgesRow}>
          {isInherited ? (
            <SMSBadge label="Default (Inherited)" variant="neutral" size="sm" />
          ) : isVisibleAtBranch ? (
            <SMSBadge
              label="Custom Override: Visible"
              variant="success"
              size="sm"
            />
          ) : (
            <SMSBadge
              label="Hidden at this branch"
              variant="danger"
              size="sm"
            />
          )}

          {hasBranchOrder ? (
            <SMSBadge
              label={`Branch Rank #${cat.branchSettings.branchDisplayOrder}`}
              variant="primary"
              size="sm"
            />
          ) : null}
        </View>

        {isEditingOrder ? (
          <View
            testID={`branch-rank-editor-${cat.id}`}
            style={[
              styles.rankEditor,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.primary,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <View style={styles.rankLabelRow}>
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: 11,
                  fontWeight: theme.typography.fontWeights.semibold,
                }}
              >
                Localized Branch Rank (digits only)
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                {orderInput.length}/4
              </Text>
            </View>
            <View style={styles.rankControlsRow}>
              <View style={styles.rankInputWrap}>
                <SMSInput
                  testID={`branch-rank-input-${cat.id}`}
                  value={orderInput}
                  onChangeText={(txt) =>
                    setOrderInput(txt.replace(/[^0-9]/g, ''))
                  }
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholder="e.g. 1"
                />
              </View>
              <SMSButton
                testID={`branch-rank-save-${cat.id}`}
                title="Save"
                size="sm"
                variant="primary"
                loading={isMutating}
                onPress={() => void handleSaveOrderOverride(cat)}
              />
              <SMSButton
                title="Cancel"
                size="sm"
                variant="ghost"
                onPress={() => setEditingOrderCatId(null)}
              />
            </View>
          </View>
        ) : null}
      </SMSCard>
    );
  };

  return (
    <View testID="branch-availability-tab" style={styles.flex}>
      <SMSInfiniteList
        testID="branch-availability-list"
        data={categories}
        keyExtractor={(item) => item.id}
        renderItem={renderBranchCategoryRow}
        listHeader={combinedHeader}
        isLoading={isLoading}
        isError={isError}
        error={error}
        isRefetching={isRefetching}
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        hasNextPage={hasNextPage}
        totalCount={totalCount}
        onLoadMore={onLoadMore}
        onRefresh={onRefresh}
        onRetryNextPage={onRetryNextPage}
        emptyTitle="No categories available"
        emptyDescription="No service categories matched your current filter."
        errorTitle="Failed to load branch availability"
        itemSpacing={10}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  headerStack: {
    gap: 12,
  },
  headerBanner: {
    padding: 14,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  storeIconBox: {
    width: 38,
    height: 38,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerContent: {
    flex: 1,
  },
  bannerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  warningBanner: {
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  warningTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  affectedStaffRow: {
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  hiddenRow: {
    opacity: 0.72,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  catIconBox: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowInfo: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  rowTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  slugChip: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionBtn: {
    width: 36,
    height: 36,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  rankEditor: {
    marginTop: 10,
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  rankLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rankControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rankInputWrap: {
    flex: 1,
  },
});
