import { useState, type ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Edit2,
  FolderTree,
  Image as ImageIcon,
  Plus,
  Scissors,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { useResolvedImageSource } from '@/lib/media/mediaService';
import { SMSInfiniteList } from '@/components/layout';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSModal,
  SMSSwitch,
} from '@/components/ui';
import { renderCategoryIcon } from '../constants/iconCatalog';
import type { ReorderCategoryItem, ServiceCategoryRecord } from '../types';

export interface CategoryGridTabProps {
  categories: ServiceCategoryRecord[];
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
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  onLoadMore?: () => void;
  onRefresh?: () => void;
  onRetryNextPage?: () => void;
  onEditCategory: (category: ServiceCategoryRecord) => void;
  onAddSubcategory: (parentCategory: ServiceCategoryRecord) => void;
  onManageMedia: (category: ServiceCategoryRecord) => void;
  onViewServices: (category: ServiceCategoryRecord) => void;
  onToggleStatus: (params: {
    id: string;
    status: 'active' | 'inactive';
  }) => Promise<unknown>;
  onDeleteCategory: (id: string) => Promise<unknown>;
  onReorderCategories?: (items: ReorderCategoryItem[]) => Promise<unknown>;
}

function CategoryThumbnailAvatar({
  thumbnailUrl,
  iconKey,
}: {
  thumbnailUrl?: string;
  iconKey: string | null;
}) {
  const theme = useSmsTheme();
  const source = useResolvedImageSource(thumbnailUrl);

  return (
    <View
      style={[
        styles.thumbTile,
        {
          backgroundColor: theme.colors.primarySoft,
          borderColor: theme.colors.primaryBorder,
          borderRadius: theme.radius.md,
        },
      ]}
    >
      {source ? (
        <Image source={source} contentFit="cover" style={StyleSheet.absoluteFill} />
      ) : (
        renderCategoryIcon(iconKey, 20, theme.colors.primary)
      )}
    </View>
  );
}

export function CategoryGridTab({
  categories,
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
  emptyTitle = 'No service categories created yet',
  emptyDescription = 'Establish top-level categories (e.g. Hair, Skin, Nails) to structure your service menu.',
  emptyActionLabel,
  onEmptyAction,
  onLoadMore,
  onRefresh,
  onRetryNextPage,
  onEditCategory,
  onAddSubcategory,
  onManageMedia,
  onViewServices,
  onToggleStatus,
  onDeleteCategory,
  onReorderCategories,
}: CategoryGridTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission();

  const canCreate = can('service_categories.create');
  const canUpdate = can('service_categories.update');
  const canDeactivate = can('service_categories.deactivate');
  const canDelete = can('service_categories.delete');
  const canReorder = can('service_categories.reorder');
  const canMedia = can('service_categories.media');

  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [pendingStatusIds, setPendingStatusIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [deletingCategory, setDeletingCategory] =
    useState<ServiceCategoryRecord | null>(null);

  const toggleExpand = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const isDeleteBlocked = Boolean(
    deletingCategory &&
      (deletingCategory.servicesCount > 0 ||
        (deletingCategory.children?.length ?? 0) > 0),
  );

  const handleStatusToggle = async (
    cat: ServiceCategoryRecord,
    nextChecked: boolean,
  ) => {
    if (pendingStatusIds.has(cat.id)) return;
    const nextStatus = nextChecked ? 'active' : 'inactive';
    setPendingStatusIds((prev) => {
      const next = new Set(prev);
      next.add(cat.id);
      return next;
    });
    try {
      await onToggleStatus({ id: cat.id, status: nextStatus });
    } catch {
      // Handled by mutation toast
    } finally {
      setPendingStatusIds((prev) => {
        const next = new Set(prev);
        next.delete(cat.id);
        return next;
      });
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (!onReorderCategories) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const existingOrders = categories.map((c) => Number(c.displayOrder) || 0);
    const sortedSlots = [...existingOrders].sort((a, b) => a - b);
    const hasUniqueSlots = new Set(sortedSlots).size === sortedSlots.length;

    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    if (!moved) return;
    reordered.splice(targetIndex, 0, moved);

    const payload: ReorderCategoryItem[] = reordered.map((cat, idx) => ({
      id: cat.id,
      displayOrder: hasUniqueSlots ? sortedSlots[idx]! : idx + 1,
    }));
    try {
      await onReorderCategories(payload);
    } catch {
      // Handled by mutation toast
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingCategory || isDeleteBlocked) return;
    try {
      await onDeleteCategory(deletingCategory.id);
      setDeletingCategory(null);
    } catch {
      // Handled by mutation toast
    }
  };

  const handleDeactivateInstead = async () => {
    if (!deletingCategory) return;
    try {
      await onToggleStatus({ id: deletingCategory.id, status: 'inactive' });
      setDeletingCategory(null);
    } catch {
      // Handled by mutation toast
    }
  };

  const renderCategoryCard = ({
    item: cat,
    index,
  }: {
    item: ServiceCategoryRecord;
    index: number;
  }) => {
    const hasChildren = (cat.children?.length ?? 0) > 0;
    const isExpanded = !collapsedIds.has(cat.id);
    const isInactive = cat.status === 'inactive';
    const isBranchHidden = cat.branchSettings?.isVisible === false;
    const thumbnail = cat.media?.find(
      (m) => m.mediaType === 'thumbnail',
    )?.mediaUrl;
    const isLastOverall =
      index === categories.length - 1 && !hasNextPage;

    return (
      <SMSCard
        testID={`category-grid-card-${cat.id}`}
        padded={false}
        style={[styles.cardOverflow, isInactive ? styles.inactiveCard : null]}
      >
        <View style={styles.cardBody}>
          {/* Header row */}
          <View style={styles.topRow}>
            <View style={styles.identityRow}>
              <CategoryThumbnailAvatar
                thumbnailUrl={thumbnail}
                iconKey={cat.iconKey}
              />
              <View style={styles.titleBlock}>
                <Text
                  numberOfLines={1}
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.bold,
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
                    numberOfLines={1}
                    style={{ color: theme.colors.textSecondary, fontSize: 10 }}
                  >
                    {cat.slug}
                  </Text>
                </View>
              </View>
            </View>

            {canDeactivate ? (
              <SMSSwitch
                testID={`grid-status-toggle-${cat.id}`}
                value={cat.status === 'active'}
                disabled={pendingStatusIds.has(cat.id)}
                onValueChange={(checked) =>
                  void handleStatusToggle(cat, checked)
                }
              />
            ) : null}
          </View>

          {/* Status Badges */}
          <View style={styles.badgesRow}>
            {isInactive ? (
              <SMSBadge label="Inactive Globally" variant="warning" size="sm" />
            ) : null}
            {isBranchHidden ? (
              <SMSBadge label="Hidden at Branch" variant="danger" size="sm" />
            ) : null}
            {cat.branchSettings?.branchDisplayOrder !== null &&
            cat.branchSettings?.branchDisplayOrder !== undefined ? (
              <SMSBadge
                label={`Rank #${cat.branchSettings.branchDisplayOrder}`}
                variant="neutral"
                size="sm"
              />
            ) : null}
          </View>

          {/* Description */}
          {cat.description ? (
            <Text
              numberOfLines={2}
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 17,
              }}
            >
              {cat.description}
            </Text>
          ) : (
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                fontStyle: 'italic',
                opacity: 0.7,
              }}
            >
              No description provided
            </Text>
          )}

          {/* Subcategories & Direct Services Section */}
          <View
            style={[
              styles.subSection,
              { borderTopColor: theme.colors.borderSubtle },
            ]}
          >
            <View style={styles.subHeaderRow}>
              <Pressable
                testID={`grid-expand-btn-${cat.id}`}
                onPress={() => toggleExpand(cat.id)}
                style={styles.subLabelRow}
              >
                {isExpanded ? (
                  <ChevronDown size={14} color={theme.colors.textMuted} />
                ) : (
                  <ChevronRight size={14} color={theme.colors.textMuted} />
                )}
                <FolderTree size={13} color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: 11,
                    fontWeight: theme.typography.fontWeights.semibold,
                  }}
                >
                  Subcategories ({cat.children?.length ?? 0})
                </Text>
              </Pressable>

              {canCreate ? (
                <Pressable
                  testID={`grid-add-sub-btn-${cat.id}`}
                  onPress={() => onAddSubcategory(cat)}
                  style={styles.addSubLink}
                >
                  <Plus size={12} color={theme.colors.primary} />
                  <Text
                    style={{
                      color: theme.colors.primary,
                      fontSize: 11,
                      fontWeight: theme.typography.fontWeights.semibold,
                    }}
                  >
                    Add Subcategory
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {isExpanded ? (
              hasChildren ? (
                <View style={styles.subCardsStack}>
                  {cat.children.map((sub) => (
                    <View
                      key={sub.id}
                      testID={`subcategory-row-${sub.id}`}
                      style={[
                        styles.subCard,
                        {
                          backgroundColor: theme.colors.surface,
                          borderColor: theme.colors.border,
                          borderRadius: theme.radius.md,
                        },
                      ]}
                    >
                      <View style={styles.subLeft}>
                        <View
                          style={[
                            styles.subIconBox,
                            {
                              backgroundColor: theme.colors.primarySoft,
                              borderColor: theme.colors.primaryBorder,
                              borderRadius: theme.radius.sm,
                            },
                          ]}
                        >
                          {renderCategoryIcon(
                            sub.iconKey,
                            13,
                            theme.colors.primary,
                          )}
                        </View>
                        <View style={styles.subMeta}>
                          <View style={styles.subTitleRow}>
                            <Text
                              numberOfLines={1}
                              style={{
                                color: theme.colors.textPrimary,
                                fontSize: theme.typography.fontSizes.xs,
                                fontWeight:
                                  theme.typography.fontWeights.semibold,
                              }}
                            >
                              {sub.name}
                            </Text>
                            {sub.status === 'inactive' ? (
                              <SMSBadge
                                label="Inactive"
                                variant="warning"
                                size="sm"
                              />
                            ) : null}
                          </View>
                          <Text
                            numberOfLines={1}
                            style={{
                              color: theme.colors.textMuted,
                              fontSize: 10,
                            }}
                          >
                            {sub.slug}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.subActions}>
                        <Pressable
                          testID={`sub-services-btn-${sub.id}`}
                          onPress={() => onViewServices(sub)}
                          style={[
                            styles.subCountChip,
                            {
                              backgroundColor: theme.colors.card,
                              borderColor: theme.colors.border,
                            },
                          ]}
                        >
                          <Scissors size={10} color={theme.colors.primary} />
                          <Text
                            style={{
                              color: theme.colors.textSecondary,
                              fontSize: 10,
                              fontWeight:
                                theme.typography.fontWeights.semibold,
                            }}
                          >
                            {sub.servicesCount}
                          </Text>
                        </Pressable>

                        {canDeactivate ? (
                          <SMSSwitch
                            testID={`sub-status-toggle-${sub.id}`}
                            value={sub.status === 'active'}
                            disabled={pendingStatusIds.has(sub.id)}
                            onValueChange={(checked) =>
                              void handleStatusToggle(sub, checked)
                            }
                          />
                        ) : null}

                        {canUpdate ? (
                          <Pressable
                            testID={`sub-edit-btn-${sub.id}`}
                            onPress={() => onEditCategory(sub)}
                            hitSlop={6}
                          >
                            <Edit2
                              size={14}
                              color={theme.colors.textSecondary}
                            />
                          </Pressable>
                        ) : null}

                        {canDelete ? (
                          <Pressable
                            testID={`sub-delete-btn-${sub.id}`}
                            onPress={() => setDeletingCategory(sub)}
                            hitSlop={6}
                          >
                            <Trash2 size={14} color={theme.colors.danger} />
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: 11,
                    fontStyle: 'italic',
                  }}
                >
                  Direct services attached to this category
                </Text>
              )
            ) : null}

            {isExpanded && cat.services && cat.services.length > 0 ? (
              <View style={styles.directSrvStack}>
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: 10,
                    fontWeight: theme.typography.fontWeights.bold,
                    letterSpacing: 0.5,
                    marginTop: 4,
                  }}
                >
                  DIRECT SERVICES ({cat.services.length})
                </Text>
                {cat.services.slice(0, 3).map((srv) => (
                  <Pressable
                    key={srv.id}
                    onPress={() => onViewServices(cat)}
                    style={[
                      styles.directSrvRow,
                      {
                        backgroundColor: theme.colors.surface,
                        borderColor: theme.colors.border,
                        borderRadius: theme.radius.sm,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        flex: 1,
                        color: theme.colors.textPrimary,
                        fontSize: 11,
                        fontWeight: theme.typography.fontWeights.semibold,
                      }}
                    >
                      {srv.name} · {srv.baseDurationMinutes}m
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.primary,
                        fontSize: 11,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      ₹
                      {Number(srv.basePriceAmount || 0).toLocaleString('en-IN')}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        </View>

        {/* Footer */}
        <View
          style={[
            styles.cardFooter,
            {
              backgroundColor: theme.colors.surface,
              borderTopColor: theme.colors.borderSubtle,
            },
          ]}
        >
          <View style={styles.footerLeft}>
            <Pressable
              testID={`grid-view-services-btn-${cat.id}`}
              onPress={() => onViewServices(cat)}
              style={styles.srvCountBtn}
            >
              <Scissors size={13} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.semibold,
                }}
              >
                {cat.servicesCount} service{cat.servicesCount === 1 ? '' : 's'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.footerActions}>
            {canReorder && onReorderCategories ? (
              <>
                <Pressable
                  testID={`grid-move-up-${cat.id}`}
                  accessibilityLabel={`Move ${cat.name} up`}
                  disabled={index === 0 || isMutating}
                  onPress={() => void handleMove(index, -1)}
                  style={[
                    styles.footerIconBtn,
                    {
                      backgroundColor: theme.colors.card,
                      opacity: index === 0 ? 0.4 : 1,
                    },
                  ]}
                >
                  <ArrowUp size={14} color={theme.colors.textSecondary} />
                </Pressable>
                <Pressable
                  testID={`grid-move-down-${cat.id}`}
                  accessibilityLabel={`Move ${cat.name} down`}
                  disabled={isLastOverall || index === categories.length - 1 || isMutating}
                  onPress={() => void handleMove(index, 1)}
                  style={[
                    styles.footerIconBtn,
                    {
                      backgroundColor: theme.colors.card,
                      opacity:
                        isLastOverall || index === categories.length - 1 ? 0.4 : 1,
                    },
                  ]}
                >
                  <ArrowDown size={14} color={theme.colors.textSecondary} />
                </Pressable>
              </>
            ) : null}

            {canMedia ? (
              <Pressable
                testID={`grid-media-btn-${cat.id}`}
                onPress={() => onManageMedia(cat)}
                style={[
                  styles.footerIconBtn,
                  { backgroundColor: theme.colors.card },
                ]}
              >
                <ImageIcon size={15} color={theme.colors.textSecondary} />
              </Pressable>
            ) : null}

            {canUpdate ? (
              <Pressable
                testID={`grid-edit-btn-${cat.id}`}
                onPress={() => onEditCategory(cat)}
                style={[
                  styles.footerIconBtn,
                  { backgroundColor: theme.colors.card },
                ]}
              >
                <Edit2 size={15} color={theme.colors.textSecondary} />
              </Pressable>
            ) : null}

            {canDelete ? (
              <Pressable
                testID={`grid-delete-btn-${cat.id}`}
                onPress={() => setDeletingCategory(cat)}
                style={[
                  styles.footerIconBtn,
                  { backgroundColor: theme.colors.dangerSoft },
                ]}
              >
                <Trash2 size={15} color={theme.colors.danger} />
              </Pressable>
            ) : null}
          </View>
        </View>
      </SMSCard>
    );
  };

  return (
    <View testID="category-grid-tab" style={styles.flex}>
      <SMSInfiniteList
        testID="category-grid-list"
        data={categories}
        keyExtractor={(item) => item.id}
        renderItem={renderCategoryCard}
        listHeader={listHeader}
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
        emptyTitle={emptyTitle}
        emptyDescription={emptyDescription}
        emptyActionLabel={emptyActionLabel}
        onEmptyAction={onEmptyAction}
        errorTitle="Failed to load service categories"
        itemSpacing={12}
      />

      <SMSModal
        testID="grid-delete-confirm-dialog"
        visible={Boolean(deletingCategory)}
        onClose={() => (isMutating ? undefined : setDeletingCategory(null))}
        dismissOnBackdropPress={!isMutating}
        showCloseButton={!isMutating}
        title={
          isDeleteBlocked
            ? 'Cannot Delete Category'
            : `Delete Category "${deletingCategory?.name ?? ''}"?`
        }
        subtitle={deletingCategory?.slug}
        footer={
          <View style={styles.deleteFooterRow}>
            <SMSButton
              testID="grid-delete-cancel-btn"
              title={isDeleteBlocked ? 'Close' : 'Cancel'}
              variant="outline"
              disabled={isMutating}
              onPress={() => setDeletingCategory(null)}
              style={styles.deleteFooterBtn}
            />
            {isDeleteBlocked ? (
              canDeactivate && deletingCategory?.status === 'active' ? (
                <SMSButton
                  testID="grid-delete-deactivate-btn"
                  title="Deactivate Instead"
                  variant="primary"
                  loading={isMutating}
                  onPress={() => void handleDeactivateInstead()}
                  style={styles.deleteFooterBtn}
                />
              ) : null
            ) : (
              <SMSButton
                testID="grid-delete-confirm-btn"
                title="Delete Category"
                variant="danger"
                loading={isMutating}
                leftIcon={<Trash2 size={15} color="#FFFFFF" />}
                onPress={() => void handleDeleteConfirm()}
                style={styles.deleteFooterBtn}
              />
            )}
          </View>
        }
      >
        {deletingCategory ? (
          <View
            style={[
              styles.deleteAlertBox,
              {
                backgroundColor: isDeleteBlocked
                  ? theme.colors.warningSoft
                  : theme.colors.dangerSoft,
                borderColor: isDeleteBlocked
                  ? theme.colors.warning
                  : theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <AlertTriangle
              size={18}
              color={
                isDeleteBlocked ? theme.colors.warning : theme.colors.danger
              }
            />
            <View style={styles.deleteAlertContent}>
              <Text
                style={{
                  color: isDeleteBlocked
                    ? theme.colors.warning
                    : theme.colors.danger,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {isDeleteBlocked
                  ? 'Category Has Attached Records'
                  : 'Confirm Category Deletion'}
              </Text>
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  marginTop: 4,
                  lineHeight: 18,
                }}
              >
                {deletingCategory.servicesCount > 0
                  ? `Cannot delete "${deletingCategory.name}" because ${deletingCategory.servicesCount} service(s) are attached to it. Please deactivate the category or reassign its services instead.`
                  : (deletingCategory.children?.length ?? 0) > 0
                    ? `Cannot delete "${deletingCategory.name}" because it has ${deletingCategory.children.length} subcategory(ies). Please delete or reassign subcategories first.`
                    : `Are you sure you want to delete "${deletingCategory.name}"? This action cannot be undone.`}
              </Text>
            </View>
          </View>
        ) : null}
      </SMSModal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  cardOverflow: {
    overflow: 'hidden',
  },
  inactiveCard: {
    opacity: 0.72,
  },
  cardBody: {
    padding: 14,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  identityRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  thumbTile: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  titleBlock: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  slugChip: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  subSection: {
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  subHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  addSubLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  subCardsStack: {
    gap: 6,
  },
  subCard: {
    borderWidth: 1,
    padding: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  subLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  subIconBox: {
    width: 26,
    height: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subMeta: {
    flex: 1,
    minWidth: 0,
  },
  subTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  subActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subCountChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  directSrvStack: {
    gap: 5,
  },
  directSrvRow: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardFooter: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  srvCountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  footerIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteFooterRow: {
    flexDirection: 'row',
    gap: 10,
  },
  deleteFooterBtn: {
    flex: 1,
  },
  deleteAlertBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    padding: 12,
  },
  deleteAlertContent: {
    flex: 1,
  },
});
