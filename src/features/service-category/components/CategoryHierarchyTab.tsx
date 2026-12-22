import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Edit2,
  Image as ImageIcon,
  Plus,
  Scissors,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import {
  SMSBadge,
  SMSCard,
  SMSConfirmationDialog,
  SMSSwitch,
} from '@/components/ui';
import { renderCategoryIcon } from '../constants/iconCatalog';
import type { ReorderCategoryItem, ServiceCategoryRecord } from '../types';

export interface CategoryHierarchyTabProps {
  categories: ServiceCategoryRecord[];
  isMutating: boolean;
  onEditCategory: (category: ServiceCategoryRecord) => void;
  onAddSubcategory: (parentCategory: ServiceCategoryRecord) => void;
  onManageMedia: (category: ServiceCategoryRecord) => void;
  onViewServices: (category: ServiceCategoryRecord) => void;
  onToggleStatus: (params: {
    id: string;
    status: 'active' | 'inactive';
  }) => Promise<unknown>;
  onDeleteCategory: (id: string) => Promise<unknown>;
  onReorderCategories: (items: ReorderCategoryItem[]) => Promise<unknown>;
}

export function CategoryHierarchyTab({
  categories,
  isMutating,
  onEditCategory,
  onAddSubcategory,
  onManageMedia,
  onViewServices,
  onToggleStatus,
  onDeleteCategory,
  onReorderCategories,
}: CategoryHierarchyTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission();

  const canCreate = can('service_categories.create');
  const canUpdate = can('service_categories.update');
  const canDeactivate = can('service_categories.deactivate');
  const canDelete = can('service_categories.delete');
  const canReorder = can('service_categories.reorder');
  const canMedia = can('service_categories.media');

  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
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

  const handleStatusToggle = async (cat: ServiceCategoryRecord) => {
    const nextStatus = cat.status === 'active' ? 'inactive' : 'active';
    try {
      await onToggleStatus({ id: cat.id, status: nextStatus });
    } catch {
      // Handled by mutation toast
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;
    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    if (!moved) return;
    reordered.splice(targetIndex, 0, moved);
    const payload: ReorderCategoryItem[] = reordered.map((cat, idx) => ({
      id: cat.id,
      displayOrder: idx + 1,
    }));
    try {
      await onReorderCategories(payload);
    } catch {
      // Handled by mutation toast
    }
  };

  const isDeleteBlocked = Boolean(
    deletingCategory &&
      (deletingCategory.servicesCount > 0 ||
        (deletingCategory.children?.length ?? 0) > 0),
  );

  const handleDeleteConfirm = async () => {
    if (!deletingCategory) return;
    if (isDeleteBlocked) {
      setDeletingCategory(null);
      return;
    }
    try {
      await onDeleteCategory(deletingCategory.id);
      setDeletingCategory(null);
    } catch {
      // Handled by mutation toast
    }
  };

  return (
    <View testID="category-hierarchy-tab" style={styles.listStack}>
      {categories.map((cat, index) => {
        const isExpanded = !collapsedIds.has(cat.id);
        const hasChildren = (cat.children?.length ?? 0) > 0;
        const isBranchHidden = cat.branchSettings?.isVisible === false;

        return (
          <SMSCard
            key={cat.id}
            testID={`category-tree-card-${cat.id}`}
            padded={false}
            style={styles.cardOverflow}
          >
            {/* Parent Header */}
            <View style={styles.parentHeader}>
              <View style={styles.parentTopRow}>
                <View style={styles.leftIdentity}>
                  <Pressable
                    testID={`category-expand-btn-${cat.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isExpanded ? `Collapse ${cat.name}` : `Expand ${cat.name}`
                    }
                    onPress={() => toggleExpand(cat.id)}
                    hitSlop={8}
                    style={[
                      styles.iconMiniBtn,
                      {
                        backgroundColor: theme.colors.surface,
                        borderRadius: theme.radius.sm,
                      },
                    ]}
                  >
                    {isExpanded ? (
                      <ChevronDown size={16} color={theme.colors.textSecondary} />
                    ) : (
                      <ChevronRight size={16} color={theme.colors.textSecondary} />
                    )}
                  </Pressable>

                  <View
                    style={[
                      styles.categoryIconBox,
                      {
                        backgroundColor: theme.colors.primarySoft,
                        borderColor: theme.colors.primaryBorder,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    {renderCategoryIcon(cat.iconKey, 18, theme.colors.primary)}
                  </View>

                  <View style={styles.titleBlock}>
                    <View style={styles.titleWrap}>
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
                            borderRadius: theme.radius.sm,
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

                    {cat.description ? (
                      <Text
                        numberOfLines={2}
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: theme.typography.fontSizes.xs,
                          marginTop: 2,
                        }}
                      >
                        {cat.description}
                      </Text>
                    ) : null}
                  </View>
                </View>

                {canDeactivate ? (
                  <SMSSwitch
                    testID={`category-status-toggle-${cat.id}`}
                    value={cat.status === 'active'}
                    disabled={isMutating}
                    onValueChange={() => void handleStatusToggle(cat)}
                  />
                ) : null}
              </View>

              {/* Metadata Badges Row */}
              <View style={styles.badgesRow}>
                {cat.status === 'inactive' ? (
                  <SMSBadge label="Inactive Globally" variant="warning" size="sm" />
                ) : null}
                {isBranchHidden ? (
                  <SMSBadge label="Hidden at Branch" variant="danger" size="sm" />
                ) : null}

                <Pressable
                  testID={`category-view-services-btn-${cat.id}`}
                  onPress={() => onViewServices(cat)}
                  style={[
                    styles.metaPill,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border,
                    },
                  ]}
                >
                  <Scissors size={11} color={theme.colors.primary} />
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: 11,
                      fontWeight: theme.typography.fontWeights.semibold,
                    }}
                  >
                    {cat.servicesCount} service{cat.servicesCount === 1 ? '' : 's'}
                  </Text>
                </Pressable>

                {hasChildren ? (
                  <View
                    style={[
                      styles.metaPill,
                      {
                        backgroundColor: theme.colors.primarySoft,
                        borderColor: theme.colors.primaryBorder,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: theme.colors.primary,
                        fontSize: 11,
                        fontWeight: theme.typography.fontWeights.semibold,
                      }}
                    >
                      {cat.children.length}{' '}
                      {cat.children.length === 1 ? 'subcategory' : 'subcategories'}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Parent Action Toolbar */}
              <View
                style={[
                  styles.toolbarRow,
                  { borderTopColor: theme.colors.borderSubtle },
                ]}
              >
                <View style={styles.reorderGroup}>
                  {canReorder ? (
                    <>
                      <Pressable
                        testID={`category-move-up-${cat.id}`}
                        accessibilityLabel={`Move ${cat.name} up`}
                        disabled={index === 0 || isMutating}
                        onPress={() => void handleMove(index, -1)}
                        style={[
                          styles.toolBtn,
                          {
                            backgroundColor: theme.colors.surface,
                            borderColor: theme.colors.border,
                            opacity: index === 0 ? 0.4 : 1,
                          },
                        ]}
                      >
                        <ArrowUp size={13} color={theme.colors.textSecondary} />
                      </Pressable>
                      <Pressable
                        testID={`category-move-down-${cat.id}`}
                        accessibilityLabel={`Move ${cat.name} down`}
                        disabled={index === categories.length - 1 || isMutating}
                        onPress={() => void handleMove(index, 1)}
                        style={[
                          styles.toolBtn,
                          {
                            backgroundColor: theme.colors.surface,
                            borderColor: theme.colors.border,
                            opacity: index === categories.length - 1 ? 0.4 : 1,
                          },
                        ]}
                      >
                        <ArrowDown size={13} color={theme.colors.textSecondary} />
                      </Pressable>
                    </>
                  ) : null}
                </View>

                <View style={styles.actionGroup}>
                  {canCreate ? (
                    <Pressable
                      testID={`category-add-sub-btn-${cat.id}`}
                      accessibilityLabel={`Add subcategory under ${cat.name}`}
                      onPress={() => onAddSubcategory(cat)}
                      style={[
                        styles.toolBtn,
                        {
                          backgroundColor: theme.colors.primarySoft,
                          borderColor: theme.colors.primaryBorder,
                        },
                      ]}
                    >
                      <Plus size={14} color={theme.colors.primary} />
                      <Text
                        style={{
                          color: theme.colors.primary,
                          fontSize: 11,
                          fontWeight: theme.typography.fontWeights.semibold,
                        }}
                      >
                        Subcategory
                      </Text>
                    </Pressable>
                  ) : null}

                  {canMedia ? (
                    <Pressable
                      testID={`category-media-btn-${cat.id}`}
                      accessibilityLabel={`Manage media for ${cat.name}`}
                      onPress={() => onManageMedia(cat)}
                      style={[
                        styles.toolBtn,
                        {
                          backgroundColor: theme.colors.surface,
                          borderColor: theme.colors.border,
                        },
                      ]}
                    >
                      <ImageIcon size={14} color={theme.colors.textSecondary} />
                    </Pressable>
                  ) : null}

                  {canUpdate ? (
                    <Pressable
                      testID={`category-edit-btn-${cat.id}`}
                      accessibilityLabel={`Edit ${cat.name}`}
                      onPress={() => onEditCategory(cat)}
                      style={[
                        styles.toolBtn,
                        {
                          backgroundColor: theme.colors.surface,
                          borderColor: theme.colors.border,
                        },
                      ]}
                    >
                      <Edit2 size={14} color={theme.colors.textSecondary} />
                    </Pressable>
                  ) : null}

                  {canDelete ? (
                    <Pressable
                      testID={`category-delete-btn-${cat.id}`}
                      accessibilityLabel={`Delete ${cat.name}`}
                      onPress={() => setDeletingCategory(cat)}
                      style={[
                        styles.toolBtn,
                        {
                          backgroundColor: theme.colors.dangerSoft,
                          borderColor: theme.colors.danger,
                        },
                      ]}
                    >
                      <Trash2 size={14} color={theme.colors.danger} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>

            {/* Expanded Accordion Body: Subcategories + Direct Services */}
            {isExpanded ? (
              <View
                style={[
                  styles.expandedBody,
                  {
                    backgroundColor: theme.colors.surface,
                    borderTopColor: theme.colors.border,
                  },
                ]}
              >
                {hasChildren ? (
                  <View style={styles.sectionBlock}>
                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontSize: 10,
                        fontWeight: theme.typography.fontWeights.bold,
                        letterSpacing: 0.6,
                      }}
                    >
                      SUBCATEGORIES ({cat.children.length})
                    </Text>

                    {cat.children.map((sub) => (
                      <View
                        key={sub.id}
                        testID={`subcategory-row-${sub.id}`}
                        style={[
                          styles.subCard,
                          {
                            backgroundColor: theme.colors.card,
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
                              14,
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
                                  fontWeight: theme.typography.fontWeights.semibold,
                                }}
                              >
                                {sub.name}
                              </Text>
                              {sub.status === 'inactive' ? (
                                <SMSBadge label="Inactive" variant="warning" size="sm" />
                              ) : null}
                            </View>
                            <Text
                              numberOfLines={1}
                              style={{ color: theme.colors.textMuted, fontSize: 10 }}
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
                                backgroundColor: theme.colors.surface,
                                borderColor: theme.colors.border,
                              },
                            ]}
                          >
                            <Scissors size={10} color={theme.colors.primary} />
                            <Text
                              style={{
                                color: theme.colors.textSecondary,
                                fontSize: 10,
                                fontWeight: theme.typography.fontWeights.semibold,
                              }}
                            >
                              {sub.servicesCount}
                            </Text>
                          </Pressable>

                          {canDeactivate ? (
                            <SMSSwitch
                              testID={`sub-status-toggle-${sub.id}`}
                              value={sub.status === 'active'}
                              disabled={isMutating}
                              onValueChange={() => void handleStatusToggle(sub)}
                            />
                          ) : null}

                          {canUpdate ? (
                            <Pressable
                              testID={`sub-edit-btn-${sub.id}`}
                              onPress={() => onEditCategory(sub)}
                              hitSlop={6}
                            >
                              <Edit2 size={14} color={theme.colors.textSecondary} />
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
                ) : null}

                {cat.services && cat.services.length > 0 ? (
                  <View style={styles.sectionBlock}>
                    <View style={styles.directSrvHeader}>
                      <Text
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: 10,
                          fontWeight: theme.typography.fontWeights.bold,
                          letterSpacing: 0.6,
                        }}
                      >
                        DIRECT SERVICES ({cat.services.length})
                      </Text>
                      <Pressable onPress={() => onViewServices(cat)}>
                        <Text
                          style={{
                            color: theme.colors.primary,
                            fontSize: 11,
                            fontWeight: theme.typography.fontWeights.semibold,
                          }}
                        >
                          View Full Details
                        </Text>
                      </Pressable>
                    </View>

                    {cat.services.map((srv) => (
                      <Pressable
                        key={srv.id}
                        onPress={() => onViewServices(cat)}
                        style={[
                          styles.directSrvCard,
                          {
                            backgroundColor: theme.colors.card,
                            borderColor: theme.colors.border,
                            borderRadius: theme.radius.md,
                          },
                        ]}
                      >
                        <View style={styles.directSrvLeft}>
                          <View
                            style={[
                              styles.srvMiniIcon,
                              { backgroundColor: theme.colors.primarySoft },
                            ]}
                          >
                            <Scissors size={12} color={theme.colors.primary} />
                          </View>
                          <View style={styles.directSrvInfo}>
                            <Text
                              numberOfLines={1}
                              style={{
                                color: theme.colors.textPrimary,
                                fontSize: theme.typography.fontSizes.xs,
                                fontWeight: theme.typography.fontWeights.semibold,
                              }}
                            >
                              {srv.name}
                            </Text>
                            <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                              {srv.baseDurationMinutes} mins
                            </Text>
                          </View>
                        </View>

                        <View style={styles.directSrvRight}>
                          <Text
                            style={{
                              color: theme.colors.textPrimary,
                              fontSize: 11,
                              fontWeight: theme.typography.fontWeights.bold,
                            }}
                          >
                            ₹{Number(srv.basePriceAmount || 0).toLocaleString('en-IN')}
                          </Text>
                          <SMSBadge
                            label={srv.status}
                            variant={srv.status === 'active' ? 'success' : 'neutral'}
                            size="sm"
                          />
                        </View>
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                {!hasChildren && (!cat.services || cat.services.length === 0) ? (
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: theme.typography.fontSizes.xs,
                      fontStyle: 'italic',
                      textAlign: 'center',
                      paddingVertical: 6,
                    }}
                  >
                    No subcategories or services assigned to this category yet.
                  </Text>
                ) : null}
              </View>
            ) : null}
          </SMSCard>
        );
      })}

      <SMSConfirmationDialog
        testID="category-delete-confirm-dialog"
        visible={Boolean(deletingCategory)}
        title={`Delete Category "${deletingCategory?.name ?? ''}"?`}
        message={
          deletingCategory && deletingCategory.servicesCount > 0
            ? `Cannot delete this category because ${deletingCategory.servicesCount} service(s) are attached to it. Please deactivate the category or reassign its services instead.`
            : deletingCategory && (deletingCategory.children?.length ?? 0) > 0
              ? `Cannot delete this category because it has ${deletingCategory.children.length} subcategory(ies). Please delete or reassign subcategories first.`
              : `Are you sure you want to delete "${deletingCategory?.name ?? ''}"? This action cannot be undone.`
        }
        confirmLabel={isDeleteBlocked ? 'Dismiss' : 'Delete Category'}
        cancelLabel={isDeleteBlocked ? 'Close' : 'Cancel'}
        destructive={!isDeleteBlocked}
        loading={isMutating}
        onCancel={() => setDeletingCategory(null)}
        onConfirm={() => void handleDeleteConfirm()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  listStack: {
    gap: 12,
  },
  cardOverflow: {
    overflow: 'hidden',
  },
  parentHeader: {
    padding: 14,
    gap: 10,
  },
  parentTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    minWidth: 0,
  },
  iconMiniBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  categoryIconBox: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  slugChip: {
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  reorderGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  expandedBody: {
    padding: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  sectionBlock: {
    gap: 8,
  },
  subCard: {
    borderWidth: 1,
    padding: 10,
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
    width: 28,
    height: 28,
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
    gap: 6,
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
  directSrvHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  directSrvCard: {
    borderWidth: 1,
    padding: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  directSrvLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  srvMiniIcon: {
    width: 24,
    height: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  directSrvInfo: {
    flex: 1,
    minWidth: 0,
  },
  directSrvRight: {
    alignItems: 'flex-end',
    gap: 3,
  },
});
