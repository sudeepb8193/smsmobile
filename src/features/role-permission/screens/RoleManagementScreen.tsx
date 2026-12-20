import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  ExternalLink,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Shield,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDropdown, SMSSearchInput, type SMSDropdownOption } from '@/components/forms';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
} from '@/components/ui';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import { useRoleList } from '../hooks/useRolePermission';
import { RolePermissionNavTabs } from '../components/RolePermissionNavTabs';
import { RolePermissionMatrix } from '../components/RolePermissionMatrix';
import { CreateRoleModal } from '../components/CreateRoleModal';
import { CreateModuleModal } from '../components/CreateModuleModal';
import { EditModuleModal } from '../components/EditModuleModal';
import type { ModulePermissionGroup, RolePermissionTabKey, RoleSummary } from '../types';

export function RoleManagementScreen() {
  const router = useRouter();
  const theme = useSmsTheme();

  const {
    roles,
    selectedRole,
    selectedRoleId,
    setSelectedRoleId,
    roleSearch,
    setRoleSearch,
    roleTypeFilter,
    setRoleTypeFilter,
    isLoadingRoles,
    rolesError,
    refetchRoles,

    modules,
    branches,
    assignments,
    isLoadingMatrix,
    matrixError,
    concurrencyError,
    refetchMatrix,

    isDirty,
    selectedCount,
    totalAvailableCount,
    isActionGranted,
    togglePermission,
    selectAllInModule,
    deselectAllInModule,
    setModuleKeysGranted,
    selectAllGlobal,
    deselectAllGlobal,
    setModuleBranchScope,
    toggleModuleRestrictedBranch,
    discardChanges,

    savePermissions,
    isSaving,
    createRole,
    isCreatingRole,
    deleteRole,
    isDeletingRole,
    createModule,
    isCreatingModule,
    updateModule,
    isUpdatingModule,
    deleteModule,
    isDeletingModule,
  } = useRoleList({ superAdminMode: true });

  const [moduleSearch, setModuleSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState<string>('all');

  const [createRoleOpen, setCreateRoleOpen] = useState(false);
  const [createModuleOpen, setCreateModuleOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<ModulePermissionGroup | null>(null);
  const [deletingRole, setDeletingRole] = useState<RoleSummary | null>(null);
  const [deletingModule, setDeletingModule] = useState<ModulePermissionGroup | null>(null);

  const [pendingSwitchAction, setPendingSwitchAction] = useState<
    | { type: 'role'; roleId: string }
    | { type: 'tab'; tab: RolePermissionTabKey }
    | null
  >(null);

  const moduleFilterOptions: SMSDropdownOption<string>[] = useMemo(() => {
    const base: SMSDropdownOption<string>[] = [
      { label: 'All Modules', value: 'all' },
      { label: 'With Granted Permissions Only', value: 'granted' },
      { label: 'Fully Revoked Modules Only', value: 'revoked' },
    ];
    for (const mod of modules) {
      base.push({
        label: mod.moduleLabel || mod.moduleCode,
        value: mod.moduleCode,
      });
    }
    return base;
  }, [modules]);

  const filteredModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    return modules.filter((mod) => {
      if (moduleFilter === 'granted') {
        const hasGranted = mod.permissions.some((p) => isActionGranted(p.key));
        if (!hasGranted) return false;
      } else if (moduleFilter === 'revoked') {
        const hasGranted = mod.permissions.some((p) => isActionGranted(p.key));
        if (hasGranted) return false;
      } else if (moduleFilter !== 'all' && mod.moduleCode !== moduleFilter) {
        return false;
      }

      if (!q) return true;
      const matchesMod =
        mod.moduleLabel.toLowerCase().includes(q) ||
        mod.moduleCode.toLowerCase().includes(q);
      if (matchesMod) return true;
      return mod.permissions.some(
        (p) =>
          p.label.toLowerCase().includes(q) || p.key.toLowerCase().includes(q),
      );
    });
  }, [isActionGranted, moduleFilter, moduleSearch, modules]);

  const handleSelectRole = (roleId: string) => {
    if (roleId === selectedRoleId) return;
    if (isDirty) {
      setPendingSwitchAction({ type: 'role', roleId });
      return;
    }
    setSelectedRoleId(roleId);
  };

  const handleBeforeTabChange = (nextTab: RolePermissionTabKey) => {
    if (isDirty) {
      setPendingSwitchAction({ type: 'tab', tab: nextTab });
      return false;
    }
    return true;
  };

  const confirmDiscardAndProceed = () => {
    const action = pendingSwitchAction;
    setPendingSwitchAction(null);
    discardChanges();
    if (!action) return;
    if (action.type === 'role') {
      setSelectedRoleId(action.roleId);
    } else if (action.tab === 'permissions') {
      router.replace('/(staff)/roles/permissions' as never);
    } else if (action.tab === 'overrides') {
      router.replace('/(staff)/roles/staff-overrides' as never);
    }
  };

  const handleConfirmDeleteRole = async () => {
    if (!deletingRole) return;
    try {
      await deleteRole(deletingRole.id);
      setDeletingRole(null);
    } catch {
      // Mutation toast handles API errors
    }
  };

  const handleConfirmDeleteModule = async () => {
    if (!deletingModule) return;
    try {
      await deleteModule(deletingModule.moduleCode);
      setDeletingModule(null);
    } catch {
      // Mutation toast handles API errors
    }
  };

  const isSelectedSystemRole =
    selectedRole?.roleType === 'system' || Boolean(selectedRole?.isSystem);

  return (
    <SMSScreen
      scrollable
      keyboardAware
      header={
        <AppHeader
          testID="role-management-header"
          title="Roles & Access Control"
          subtitle="Super Admin Permission Matrix"
          onBackPress={() => router.back()}
          rightAction={
            <SMSButton
              testID="header-create-role-button"
              title="New Role"
              variant="secondary"
              size="sm"
              leftIcon={<Plus size={14} color={theme.colors.primary} />}
              onPress={() => setCreateRoleOpen(true)}
            />
          }
        />
      }
      footer={
        isDirty && selectedRole ? (
          <View
            testID="role-matrix-sticky-save-bar"
            style={[
              styles.stickyFooter,
              {
                backgroundColor: theme.colors.card,
                borderTopColor: theme.colors.border,
              },
            ]}
          >
            <View style={styles.stickyFooterInfo}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Unsaved matrix edits
              </Text>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                }}
              >
                {selectedCount} / {totalAvailableCount} granted for {selectedRole.name}
              </Text>
            </View>
            <View style={styles.stickyFooterActions}>
              <SMSButton
                testID="discard-role-permissions-btn"
                title="Discard"
                variant="outline"
                size="sm"
                leftIcon={<RotateCcw size={14} color={theme.colors.primary} />}
                disabled={isSaving}
                onPress={discardChanges}
              />
              <SMSButton
                testID="save-role-permissions-btn"
                title="Save"
                variant="primary"
                size="sm"
                loading={isSaving}
                leftIcon={<Save size={14} color={theme.colors.onPrimary} />}
                onPress={() => {
                  void savePermissions().catch(() => undefined);
                }}
              />
            </View>
          </View>
        ) : undefined
      }
    >
      <RolePermissionNavTabs
        activeTab="roles"
        onBeforeNavigate={handleBeforeTabChange}
      />

      {/* Role Catalog & Selector Card */}
      <SMSCard style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleWrap}>
            <Shield size={18} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Role Catalog ({roles.length})
            </Text>
          </View>
          <SMSButton
            testID="open-create-role-modal-btn"
            title="Create Role"
            variant="outline"
            size="sm"
            leftIcon={<Plus size={14} color={theme.colors.primary} />}
            onPress={() => setCreateRoleOpen(true)}
          />
        </View>

        <SMSSearchInput
          testID="role-search-input"
          placeholder="Search roles by name..."
          value={roleSearch}
          onChangeText={setRoleSearch}
          containerStyle={styles.searchMargin}
        />

        <View style={styles.filterChipRow}>
          {(
            [
              { key: 'all', label: 'All Roles' },
              { key: 'system', label: 'System' },
              { key: 'custom', label: 'Custom' },
            ] as const
          ).map((item) => {
            const active = roleTypeFilter === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setRoleTypeFilter(item.key)}
                style={[
                  styles.filterChip,
                  {
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                    backgroundColor: active
                      ? theme.colors.primarySoft
                      : theme.colors.surface,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? theme.colors.primary : theme.colors.textSecondary,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.semibold,
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isLoadingRoles ? (
          <SMSLoading label="Loading role catalog..." />
        ) : rolesError ? (
          <SMSErrorState
            title="Unable to Load Roles"
            message={rolesError}
            onRetry={() => refetchRoles()}
          />
        ) : roles.length === 0 ? (
          <SMSEmptyState
            title="No Roles Found"
            description="Adjust filters or create a new custom role."
          />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.rolesHorizontalList}
          >
            {roles.map((r) => {
              const selected = r.id === selectedRoleId;
              const isSys = r.roleType === 'system' || Boolean(r.isSystem);
              return (
                <Pressable
                  key={r.id}
                  testID={`role-pill-${r.id}`}
                  onPress={() => handleSelectRole(r.id)}
                  style={[
                    styles.roleCardPill,
                    {
                      borderColor: selected ? theme.colors.primary : theme.colors.border,
                      backgroundColor: selected
                        ? theme.colors.primarySoft
                        : theme.colors.surface,
                    },
                  ]}
                >
                  <View style={styles.rolePillTop}>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: selected
                          ? theme.colors.primary
                          : theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.sm,
                        fontWeight: theme.typography.fontWeights.bold,
                        flex: 1,
                      }}
                    >
                      {r.name}
                    </Text>
                    <SMSBadge
                      label={isSys ? 'System' : 'Custom'}
                      variant={isSys ? 'gold' : 'primary'}
                      size="sm"
                    />
                  </View>
                  <View style={styles.rolePillMeta}>
                    <View style={styles.metaIconRow}>
                      <Users size={12} color={theme.colors.textMuted} />
                      <Text
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: 11,
                        }}
                      >
                        {r.activeUsersCount ?? 0} users
                      </Text>
                    </View>
                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontSize: 11,
                      }}
                    >
                      {r.permissionsCount ?? 0} perms
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </SMSCard>

      {/* Selected Role Summary & Global Bulk Toolbar */}
      {selectedRole ? (
        <SMSCard style={styles.sectionCard}>
          <View style={styles.selectedHeader}>
            <View style={styles.selectedTitleBlock}>
              <View style={styles.selectedBadgeRow}>
                <Text
                  testID="selected-role-name"
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.lg,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {selectedRole.name}
                </Text>
                <SMSBadge
                  label={selectedRole.status === 'active' ? 'Active' : 'Inactive'}
                  variant={selectedRole.status === 'active' ? 'success' : 'neutral'}
                  size="sm"
                />
                <SMSBadge
                  label={`${selectedCount} / ${totalAvailableCount} granted`}
                  variant="primary"
                  size="sm"
                />
              </View>
              {selectedRole.description ? (
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                    marginTop: 4,
                  }}
                >
                  {selectedRole.description}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.globalBulkActions}>
            <SMSButton
              testID="grant-all-permissions-btn"
              title="Grant All"
              variant="outline"
              size="sm"
              leftIcon={<CheckCircle2 size={14} color={theme.colors.primary} />}
              onPress={selectAllGlobal}
            />
            <SMSButton
              testID="revoke-all-permissions-btn"
              title="Revoke All"
              variant="ghost"
              size="sm"
              leftIcon={<XCircle size={14} color={theme.colors.danger} />}
              onPress={deselectAllGlobal}
            />
            <SMSButton
              testID="open-standalone-matrix-btn"
              title="Full View"
              variant="ghost"
              size="sm"
              leftIcon={<ExternalLink size={14} color={theme.colors.primary} />}
              onPress={() =>
                router.push(`/(staff)/roles/${selectedRole.id}/permissions` as never)
              }
            />
            {!isSelectedSystemRole ? (
              <SMSButton
                testID="delete-custom-role-btn"
                title="Delete"
                variant="danger"
                size="sm"
                leftIcon={<Trash2 size={14} color={theme.colors.onPrimary} />}
                onPress={() => setDeletingRole(selectedRole)}
              />
            ) : null}
          </View>
        </SMSCard>
      ) : null}

      {/* Module Search, Filter & Dynamic Module Management Toolbar */}
      {selectedRole ? (
        <SMSCard style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Module Matrix ({filteredModules.length})
            </Text>
            <SMSButton
              testID="open-create-module-btn"
              title="Add Module"
              variant="secondary"
              size="sm"
              leftIcon={<Layers size={14} color={theme.colors.primary} />}
              onPress={() => setCreateModuleOpen(true)}
            />
          </View>

          <SMSSearchInput
            testID="module-search-input"
            placeholder="Search modules or permission keys..."
            value={moduleSearch}
            onChangeText={setModuleSearch}
            containerStyle={styles.searchMargin}
          />

          <SMSDropdown
            testID="module-filter-dropdown"
            label="Filter Modules"
            options={moduleFilterOptions}
            value={moduleFilter}
            onChange={setModuleFilter}
            searchable
          />
        </SMSCard>
      ) : null}

      {/* Interactive Module Matrix */}
      {selectedRole ? (
        isLoadingMatrix ? (
          <SMSLoading label="Loading permission matrix..." />
        ) : matrixError ? (
          <SMSErrorState
            title="Unable to Load Matrix"
            message={matrixError}
            onRetry={() => refetchMatrix()}
          />
        ) : (
          <RolePermissionMatrix
            modules={filteredModules}
            branches={branches}
            assignments={assignments}
            isActionGranted={isActionGranted}
            onTogglePermission={togglePermission}
            onSelectAllModule={selectAllInModule}
            onDeselectAllModule={deselectAllInModule}
            onSetModuleKeysGranted={setModuleKeysGranted}
            onChangeBranchScope={setModuleBranchScope}
            onToggleRestrictedBranch={toggleModuleRestrictedBranch}
            onEditModule={(mod) => setEditingModule(mod)}
            onDeleteModule={(mod) => setDeletingModule(mod)}
            concurrencyError={concurrencyError}
            onReloadConcurrency={() => refetchMatrix()}
          />
        )
      ) : null}

      {/* Modals & Confirmation Dialogs */}
      <CreateRoleModal
        visible={createRoleOpen}
        onClose={() => setCreateRoleOpen(false)}
        roles={roles}
        loading={isCreatingRole}
        onSubmit={createRole}
      />

      <CreateModuleModal
        visible={createModuleOpen}
        onClose={() => setCreateModuleOpen(false)}
        loading={isCreatingModule}
        onSubmit={createModule}
      />

      <EditModuleModal
        visible={Boolean(editingModule)}
        moduleGroup={editingModule}
        onClose={() => setEditingModule(null)}
        loading={isUpdatingModule}
        onSubmit={(code, payload) => updateModule({ moduleCode: code, payload })}
      />

      <SMSConfirmationDialog
        testID="delete-role-dialog"
        visible={Boolean(deletingRole)}
        title="Delete Custom Role?"
        message={`Are you sure you want to delete "${deletingRole?.name ?? ''}"? Users must be reassigned before deletion succeeds.`}
        confirmLabel="Delete Role"
        destructive
        loading={isDeletingRole}
        onConfirm={handleConfirmDeleteRole}
        onCancel={() => setDeletingRole(null)}
      />

      <SMSConfirmationDialog
        testID="delete-module-dialog"
        visible={Boolean(deletingModule)}
        title="Delete Permission Module?"
        message={`Remove dynamic module "${deletingModule?.moduleLabel ?? ''}" (${deletingModule?.moduleCode ?? ''}) and its permission keys?`}
        confirmLabel="Delete Module"
        destructive
        loading={isDeletingModule}
        onConfirm={handleConfirmDeleteModule}
        onCancel={() => setDeletingModule(null)}
      />

      <SMSConfirmationDialog
        testID="discard-changes-dialog"
        visible={Boolean(pendingSwitchAction)}
        title="Unsaved Permission Changes"
        message="You have unsaved edits in the permission matrix. Discard them and continue?"
        confirmLabel="Discard & Switch"
        destructive
        onConfirm={confirmDiscardAndProceed}
        onCancel={() => setPendingSwitchAction(null)}
      />
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    marginBottom: 12,
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchMargin: {
    marginTop: 2,
  },
  filterChipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  rolesHorizontalList: {
    gap: 10,
    paddingVertical: 2,
  },
  roleCardPill: {
    width: 196,
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  rolePillTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rolePillMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  selectedTitleBlock: {
    flex: 1,
  },
  selectedBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  globalBulkActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  stickyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  stickyFooterInfo: {
    flex: 1,
  },
  stickyFooterActions: {
    flexDirection: 'row',
    gap: 8,
  },
});
