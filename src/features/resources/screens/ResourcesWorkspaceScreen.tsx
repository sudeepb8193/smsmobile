import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Building2 } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS, hasRole } from '@/lib/permissions';
import { useAuthStore } from '@/store/authStore';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDropdown } from '@/components/forms';
import { SMSEmptyState } from '@/components/feedback';
import { SMSTabs } from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import {
  useResourceMutations,
  useResourceOverviewQuery,
  useResourceTypesSelectQuery,
} from '../hooks/useResources';
import type {
  BulkCreateResourcesPayload,
  CreateResourcePayload,
  ResourceBranchRef,
} from '../types';
import { ResourceOverviewTab } from '../components/ResourceOverviewTab';
import { ResourceTypesTab } from '../components/ResourceTypesTab';
import { ResourcesTab } from '../components/ResourcesTab';
import { ResourceAvailabilityTab } from '../components/ResourceAvailabilityTab';
import { ResourceMaintenanceTab } from '../components/ResourceMaintenanceTab';
import { ResourceModal } from '../components/modals/ResourceModal';
import { BulkCreateResourceModal } from '../components/modals/BulkCreateResourceModal';
import type { ResourceBlockPrefill } from '../components/modals/ResourceBlockModal';

export type ResourceWorkspaceTabKey =
  | 'overview'
  | 'instances'
  | 'types'
  | 'availability'
  | 'maintenance';

export const RESOURCE_ALLOWED_ROLES = [
  OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
  OFFICIAL_ROLE_SLUGS.OWNER,
  OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
  OFFICIAL_ROLE_SLUGS.FRONT_DESK,
  OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
] as const;

export const RESOURCE_MAINTENANCE_ROLES = [
  OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
  OFFICIAL_ROLE_SLUGS.OWNER,
  OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
] as const;

export interface ResourcesWorkspaceScreenProps {
  initialTab?: ResourceWorkspaceTabKey;
}

export function ResourcesWorkspaceScreen({
  initialTab = 'overview',
}: ResourcesWorkspaceScreenProps) {
  const router = useRouter();
  const theme = useSmsTheme();
  const user = useAuthStore((s) => s.user);
  const { can, isSuperAdmin } = usePermission();
  const {
    organisations,
    selectedOrganization,
    setSelectedOrganization,
    branches,
    selectedBranch,
  } = useBranch();

  const isOwner = hasRole(user, [OFFICIAL_ROLE_SLUGS.OWNER]);
  const isBranchManager = hasRole(user, [OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER]);

  const organizationId = isSuperAdmin
    ? selectedOrganization?.id || user?.organizationId
    : user?.organizationId;

  const canManageTypes = isSuperAdmin || isOwner;
  const canCreateResource = can('resource.create');
  const canEditResource = can('resource.edit');
  const canDeleteResource = can('resource.delete');
  const canManageMaintenance = isSuperAdmin || isOwner || isBranchManager;

  const [selectedTab, setSelectedTab] =
    useState<ResourceWorkspaceTabKey>(initialTab);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickBulkOpen, setQuickBulkOpen] = useState(false);
  const [blockPrefill, setBlockPrefill] =
    useState<ResourceBlockPrefill | null>(null);
  const [maintenanceResourceId, setMaintenanceResourceId] = useState('');
  const [openMaintenanceSignal, setOpenMaintenanceSignal] = useState(false);

  const normalizedBranches: ResourceBranchRef[] = useMemo(
    () =>
      branches.map((b) => ({
        id: b.id,
        name: b.name,
        code: b.code,
        status: b.status,
      })),
    [branches],
  );
  const activeBranchId =
    selectedBranch?.id || normalizedBranches[0]?.id || '';

  const overviewQuery = useResourceOverviewQuery(
    organizationId,
    selectedBranch?.id,
    Boolean(organizationId) && can('resource.view'),
  );
  const typesQuery = useResourceTypesSelectQuery(
    organizationId,
    Boolean(organizationId) && can('resource.view'),
  );
  const resourceTypes = typesQuery.data?.items || [];
  const mutations = useResourceMutations(organizationId);

  const tabs = useMemo(
    () => [
      { key: 'overview' as const, label: 'Overview' },
      { key: 'instances' as const, label: 'Resources' },
      { key: 'types' as const, label: 'Resource Types' },
      { key: 'availability' as const, label: 'Availability & Blocking' },
      ...(canManageMaintenance
        ? [{ key: 'maintenance' as const, label: 'Maintenance History' }]
        : []),
    ],
    [canManageMaintenance],
  );

  const activeTab: ResourceWorkspaceTabKey = tabs.some(
    (t) => t.key === selectedTab,
  )
    ? selectedTab
    : 'overview';

  const requiredPolicy =
    initialTab === 'maintenance'
      ? {
          allowedRoles: RESOURCE_MAINTENANCE_ROLES,
          requiredPermission: 'resource.view',
        }
      : {
          allowedRoles: RESOURCE_ALLOWED_ROLES,
          requiredPermission: 'resource.view',
        };

  return (
    <RoutePermissionGate
      title={
        initialTab === 'maintenance'
          ? 'Resource Maintenance'
          : 'Resource Management'
      }
      onBackPress={() => router.back()}
      policy={requiredPolicy}
    >
      <SMSScreen
        scrollable={false}
        padded={false}
        keyboardAware
        header={
          <AppHeader
            testID="resources-header"
            title="Resource Management"
            subtitle={
              selectedBranch
                ? `${selectedBranch.name} • Rooms, stations & equipment`
                : 'Physical rooms, chairs, blocks & maintenance'
            }
            onBackPress={() => router.back()}
          />
        }
      >
        {!organizationId ? (
          <View style={styles.emptyWrap}>
            <SMSEmptyState
              icon={<Building2 size={32} color={theme.colors.primary} />}
              title="No Organization Selected"
              description="Choose an organization from the platform directory or selector to view its resources."
            />
          </View>
        ) : (
          <View style={styles.workspace}>
            {isSuperAdmin && organisations.length > 0 ? (
              <View style={styles.orgSelectWrap}>
                <SMSDropdown
                  testID="resources-org-selector"
                  label="Target Organization"
                  options={organisations.map((o) => ({
                    value: o.id,
                    label: o.name,
                  }))}
                  value={organizationId}
                  onChange={(orgId) => {
                    const matched = organisations.find((o) => o.id === orgId);
                    if (matched) {
                      void setSelectedOrganization(matched);
                    }
                  }}
                />
              </View>
            ) : null}

            <View style={styles.tabsWrap}>
              <SMSTabs<ResourceWorkspaceTabKey>
                testID="resources-workspace-tabs"
                scrollable
                items={tabs}
                activeKey={activeTab}
                onChange={setSelectedTab}
              />
            </View>

            <View style={styles.tabBody}>
              {activeTab === 'overview' ? (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.overviewContent}
                >
                  <ResourceOverviewTab
                    overview={overviewQuery.data}
                    loading={overviewQuery.isLoading}
                    isError={overviewQuery.isError}
                    onRetry={() => void overviewQuery.refetch()}
                    onNavigateTab={setSelectedTab}
                    canCreateResource={canCreateResource}
                    canManageMaintenance={canManageMaintenance}
                    onOpenCreateResource={() => setQuickCreateOpen(true)}
                    onOpenBulkCreate={() => setQuickBulkOpen(true)}
                    onOpenCreateBlock={() => {
                      setBlockPrefill({ branchId: activeBranchId });
                      setSelectedTab('availability');
                    }}
                    onOpenCreateMaintenance={() => {
                      setMaintenanceResourceId('');
                      setOpenMaintenanceSignal(true);
                      setSelectedTab('maintenance');
                    }}
                  />
                </ScrollView>
              ) : null}

              {activeTab === 'instances' ? (
                <ResourcesTab
                  key={`instances-${activeBranchId || 'default'}`}
                  organizationId={organizationId}
                  branches={normalizedBranches}
                  activeBranchId={activeBranchId}
                  allowBranchSelect={isSuperAdmin}
                  canCreate={canCreateResource}
                  canEdit={canEditResource}
                  canDelete={canDeleteResource}
                  canManageMaintenance={canManageMaintenance}
                  onQuickBlockResource={(resource) => {
                    setBlockPrefill({
                      resourceId: resource.id,
                      branchId: resource.branchId,
                    });
                    setSelectedTab('availability');
                  }}
                  onQuickLogMaintenance={(resource) => {
                    setMaintenanceResourceId(resource.id);
                    setOpenMaintenanceSignal(true);
                    setSelectedTab('maintenance');
                  }}
                />
              ) : null}

              {activeTab === 'types' ? (
                <ResourceTypesTab
                  organizationId={organizationId}
                  canManageTypes={canManageTypes}
                />
              ) : null}

              {activeTab === 'availability' ? (
                <ResourceAvailabilityTab
                  key={`availability-${activeBranchId || 'default'}`}
                  organizationId={organizationId}
                  branches={normalizedBranches}
                  activeBranchId={activeBranchId}
                  allowBranchSelect={isSuperAdmin}
                  canCreate={canCreateResource}
                  canEdit={canEditResource}
                  canDelete={canDeleteResource}
                  initialPrefill={blockPrefill}
                  onClearInitialPrefill={() => setBlockPrefill(null)}
                />
              ) : null}

              {activeTab === 'maintenance' && canManageMaintenance ? (
                <ResourceMaintenanceTab
                  key={`maintenance-${activeBranchId || 'default'}`}
                  organizationId={organizationId}
                  branches={normalizedBranches}
                  activeBranchId={activeBranchId}
                  allowBranchSelect={isSuperAdmin}
                  canManageMaintenance={canManageMaintenance}
                  initialResourceId={maintenanceResourceId}
                  openModalSignal={openMaintenanceSignal}
                  onClearModalSignal={() => {
                    setOpenMaintenanceSignal(false);
                    setMaintenanceResourceId('');
                  }}
                />
              ) : null}
            </View>
          </View>
        )}

        <ResourceModal
          visible={quickCreateOpen}
          onClose={() => setQuickCreateOpen(false)}
          onSubmit={(dto) =>
            mutations.createResource.mutateAsync(dto as CreateResourcePayload)
          }
          resourceTypes={resourceTypes}
          branches={normalizedBranches}
          defaultBranchId={activeBranchId}
          allowBranchSelect={isSuperAdmin}
          loading={mutations.createResource.isPending}
        />

        <BulkCreateResourceModal
          visible={quickBulkOpen}
          onClose={() => setQuickBulkOpen(false)}
          onSubmit={(dto) =>
            mutations.bulkCreateResources.mutateAsync(
              dto as BulkCreateResourcesPayload,
            )
          }
          resourceTypes={resourceTypes}
          branches={normalizedBranches}
          defaultBranchId={activeBranchId}
          allowBranchSelect={isSuperAdmin}
          loading={mutations.bulkCreateResources.isPending}
        />
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  workspace: { flex: 1 },
  emptyWrap: { flex: 1, padding: 16, justifyContent: 'center' },
  orgSelectWrap: { paddingHorizontal: 16, paddingTop: 10 },
  tabsWrap: { paddingHorizontal: 16, paddingVertical: 10 },
  tabBody: { flex: 1 },
  overviewContent: { padding: 16, paddingBottom: 32 },
});
