import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, RefreshCw } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import { SMSButton, SMSIconButton, SMSTabs } from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import {
  DEFAULT_CATEGORY_PAGE_LIMIT,
  useAllCategoriesQuery,
  useInfiniteCategoryTreeQuery,
  useServiceCategoryMutations,
} from '../hooks/useServiceCategories';
import { CategoryGridTab } from '../components/CategoryGridTab';
import { BranchAvailabilityTab } from '../components/BranchAvailabilityTab';
import { PortalAppearanceTab } from '../components/PortalAppearanceTab';
import { CategoryFormModal } from '../components/CategoryFormModal';
import { CategoryServicesModal } from '../components/CategoryServicesModal';
import type { ServiceCategoryRecord } from '../types';

type CategoryTabKey =
  | 'hierarchy'
  | 'branch-availability'
  | 'portal-appearance';
type StatusFilter = 'all' | 'active' | 'inactive';

export interface ServiceCategoryScreenProps {
  initialTab?: CategoryTabKey;
}

export function ServiceCategoryScreen({
  initialTab = 'hierarchy',
}: ServiceCategoryScreenProps) {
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

  const [activeTab, setActiveTab] = useState<CategoryTabKey>(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Modals & cross-tab selection
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<ServiceCategoryRecord | null>(null);
  const [parentForSubcategory, setParentForSubcategory] =
    useState<ServiceCategoryRecord | null>(null);
  const [mediaTargetCategory, setMediaTargetCategory] =
    useState<ServiceCategoryRecord | null>(null);
  const [servicesModalCategory, setServicesModalCategory] =
    useState<ServiceCategoryRecord | null>(null);

  const canCreate = can('service_categories.create');

  // Infinite paginated backend query (default limit = 10, backend status & search filtering)
  const treeQuery = useInfiniteCategoryTreeQuery({
    organizationId: effectiveOrgId,
    branchId: activeBranchId,
    includeInactive: true,
    status: statusFilter,
    search: debouncedSearch,
    limit: DEFAULT_CATEGORY_PAGE_LIMIT,
    enabled: Boolean(effectiveOrgId),
  });

  // Full category query for Portal Appearance category selector & parent picker
  const allCategoriesQuery = useAllCategoriesQuery({
    organizationId: effectiveOrgId,
    branchId: activeBranchId,
    includeInactive: true,
    enabled:
      Boolean(effectiveOrgId) &&
      (activeTab === 'portal-appearance' || isFormModalOpen),
  });

  const mutations = useServiceCategoryMutations(effectiveOrgId);

  const categories = useMemo(
    () => treeQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [treeQuery.data?.pages],
  );

  const totalCount =
    treeQuery.data?.pages?.[0]?.meta?.total ?? categories.length;

  const topLevelCategories = useMemo(() => {
    const source = allCategoriesQuery.data ?? categories;
    return source.filter((cat) => !cat.parentCategoryId);
  }, [allCategoriesQuery.data, categories]);

  const tabs = useMemo(
    () => [
      {
        key: 'hierarchy' as const,
        label: 'Category Hierarchy',
        badgeCount: totalCount,
      },
      {
        key: 'branch-availability' as const,
        label: 'Branch Availability',
      },
      {
        key: 'portal-appearance' as const,
        label: 'Portal Appearance',
      },
    ],
    [totalCount],
  );

  const handleOpenCreateModal = () => {
    setEditingCategory(null);
    setParentForSubcategory(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (cat: ServiceCategoryRecord) => {
    setEditingCategory(cat);
    setParentForSubcategory(null);
    setIsFormModalOpen(true);
  };

  const handleOpenAddSubcategory = (parentCat: ServiceCategoryRecord) => {
    setEditingCategory(null);
    setParentForSubcategory(parentCat);
    setIsFormModalOpen(true);
  };

  const handleManageMedia = (cat: ServiceCategoryRecord) => {
    setMediaTargetCategory(cat);
    setActiveTab('portal-appearance');
  };

  const isMutating =
    mutations.createCategory.isPending ||
    mutations.updateCategory.isPending ||
    mutations.deleteCategory.isPending ||
    mutations.reorderCategories.isPending ||
    mutations.updateBranchSettings.isPending;

  const topControlsHeader = (
    <View style={styles.controlsStack}>
      <SMSTabs
        testID="service-category-tabs"
        scrollable
        items={tabs}
        activeKey={activeTab}
        onChange={setActiveTab}
      />

      {isSuperAdmin && organisations.length > 0 ? (
        <SMSDropdown
          testID="service-category-org-select"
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
          testID="service-category-branch-select"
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

      {activeTab !== 'portal-appearance' ? (
        <View style={styles.filterBlock}>
          <SMSSearchInput
            testID="service-category-search-input"
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholder="Search categories or slugs..."
          />

          <View style={styles.statusChips}>
            {(['all', 'active', 'inactive'] as const).map((st) => {
              const selected = statusFilter === st;
              return (
                <Pressable
                  key={st}
                  testID={`service-category-status-${st}`}
                  onPress={() => setStatusFilter(st)}
                  style={[
                    styles.statusChip,
                    {
                      borderRadius: theme.radius.md,
                      backgroundColor: selected
                        ? theme.colors.primarySoft
                        : theme.colors.surface,
                      borderColor: selected
                        ? theme.colors.primary
                        : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: selected
                        ? theme.colors.primary
                        : theme.colors.textSecondary,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.semibold,
                      textTransform: 'capitalize',
                    }}
                  >
                    {st}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );

  return (
    <RoutePermissionGate
      title="Service Categories"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
        ],
        requiredPermission: 'service_categories.view',
      }}
    >
      <SMSScreen
        scrollable={activeTab === 'portal-appearance'}
        padded={activeTab === 'portal-appearance'}
        keyboardAware
        header={
          <AppHeader
            testID="service-category-header"
            title="Service Categories"
            subtitle={
              activeBranch
                ? `${activeBranch.name} • Taxonomy, availability & media`
                : 'Organize service taxonomy & portal menu'
            }
            onBackPress={() => router.back()}
            rightAction={
              <View style={styles.headerActions}>
                <SMSIconButton
                  testID="service-category-refresh-btn"
                  accessibilityLabel="Refresh Category Tree"
                  variant="ghost"
                  onPress={() => void treeQuery.refetch()}
                  icon={
                    <RefreshCw size={18} color={theme.colors.onPrimary} />
                  }
                />
                {canCreate ? (
                  <SMSButton
                    testID="service-category-new-btn"
                    title="New"
                    variant="secondary"
                    size="sm"
                    leftIcon={<Plus size={14} color={theme.colors.primary} />}
                    onPress={handleOpenCreateModal}
                  />
                ) : null}
              </View>
            }
          />
        }
      >
        {activeTab === 'hierarchy' ? (
          <CategoryGridTab
            categories={categories}
            isMutating={isMutating}
            listHeader={topControlsHeader}
            isLoading={treeQuery.isLoading}
            isError={treeQuery.isError}
            error={treeQuery.error}
            isRefetching={treeQuery.isRefetching && !treeQuery.isFetchingNextPage}
            isFetchingNextPage={treeQuery.isFetchingNextPage}
            isFetchNextPageError={treeQuery.isFetchNextPageError}
            hasNextPage={Boolean(treeQuery.hasNextPage)}
            totalCount={totalCount}
            onLoadMore={() => {
              if (treeQuery.hasNextPage && !treeQuery.isFetchingNextPage) {
                void treeQuery.fetchNextPage();
              }
            }}
            onRefresh={() => void treeQuery.refetch()}
            onRetryNextPage={() => void treeQuery.fetchNextPage()}
            emptyTitle={
              debouncedSearch
                ? 'No matching categories found'
                : 'No service categories created yet'
            }
            emptyDescription={
              debouncedSearch
                ? `No categories match "${debouncedSearch}". Try another search term or clear the filter.`
                : 'Establish top-level categories (e.g. Hair, Skin, Nails) to structure your service menu.'
            }
            emptyActionLabel={
              debouncedSearch
                ? 'Clear Search'
                : canCreate
                  ? 'Create First Category'
                  : undefined
            }
            onEmptyAction={
              debouncedSearch
                ? () => setSearchTerm('')
                : canCreate
                  ? handleOpenCreateModal
                  : undefined
            }
            onEditCategory={handleOpenEditModal}
            onAddSubcategory={handleOpenAddSubcategory}
            onManageMedia={handleManageMedia}
            onViewServices={setServicesModalCategory}
            onToggleStatus={mutations.updateCategoryStatus.mutateAsync}
            onDeleteCategory={mutations.deleteCategory.mutateAsync}
            onReorderCategories={mutations.reorderCategories.mutateAsync}
          />
        ) : activeTab === 'branch-availability' ? (
          <BranchAvailabilityTab
            categories={categories}
            activeBranchId={activeBranchId}
            activeBranchName={activeBranch?.name}
            isMutating={isMutating}
            listHeader={topControlsHeader}
            isLoading={treeQuery.isLoading}
            isError={treeQuery.isError}
            error={treeQuery.error}
            isRefetching={treeQuery.isRefetching && !treeQuery.isFetchingNextPage}
            isFetchingNextPage={treeQuery.isFetchingNextPage}
            isFetchNextPageError={treeQuery.isFetchNextPageError}
            hasNextPage={Boolean(treeQuery.hasNextPage)}
            totalCount={totalCount}
            onLoadMore={() => {
              if (treeQuery.hasNextPage && !treeQuery.isFetchingNextPage) {
                void treeQuery.fetchNextPage();
              }
            }}
            onRefresh={() => void treeQuery.refetch()}
            onRetryNextPage={() => void treeQuery.fetchNextPage()}
            onUpdateBranchSettings={mutations.updateBranchSettings.mutateAsync}
          />
        ) : (
          <View style={styles.portalContainer}>
            {topControlsHeader}
            <PortalAppearanceTab
              key={mediaTargetCategory?.id ?? 'default'}
              categories={allCategoriesQuery.data ?? categories}
              initialSelectedCategory={mediaTargetCategory}
              onUploadMedia={mutations.uploadCategoryMedia.mutateAsync}
              onDeleteMedia={mutations.deleteCategoryMedia.mutateAsync}
              onInvalidate={mutations.invalidateCategories}
            />
          </View>
        )}

        {/* Create / Edit Category Modal */}
        <CategoryFormModal
          key={`${editingCategory?.id ?? parentForSubcategory?.id ?? 'new'}-${isFormModalOpen ? 'open' : 'closed'}`}
          visible={isFormModalOpen}
          onClose={() => {
            setIsFormModalOpen(false);
            setEditingCategory(null);
            setParentForSubcategory(null);
          }}
          category={editingCategory}
          parentCategory={parentForSubcategory}
          topLevelCategories={topLevelCategories}
          organizationId={effectiveOrgId}
          isSubmitting={
            mutations.createCategory.isPending ||
            mutations.updateCategory.isPending
          }
          onCreate={mutations.createCategory.mutateAsync}
          onUpdate={mutations.updateCategory.mutateAsync}
        />

        {/* Assigned Services Modal */}
        <CategoryServicesModal
          visible={Boolean(servicesModalCategory)}
          onClose={() => setServicesModalCategory(null)}
          category={servicesModalCategory}
          branchName={activeBranch?.name}
        />
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  controlsStack: {
    gap: 12,
  },
  portalContainer: {
    gap: 14,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterBlock: {
    gap: 10,
  },
  statusChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusChip: {
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
});
