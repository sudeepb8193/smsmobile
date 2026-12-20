import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { queryClient } from '@/lib/query/queryClient';
import { isSmsApiError } from '@/lib/api/errors';
import { queryKeys } from '@/lib/query/queryKeys';
import { useUiStore } from '@/store/uiStore';
import { rolePermissionApi } from '../api/rolePermission.api';
import {
  invalidateRolePermissionQueries,
  invalidateStaffOverrideQueries,
  syncCurrentUserPermissions,
} from '../api/rolePermission.queries';
import type {
  BackendRolePermissionAssignment,
  BranchScope,
  CreateModulePayload,
  CreateRolePayload,
  CreateStaffOverridePayload,
  ModulePermissionGroup,
  PermissionAssignmentInput,
  PermissionCatalogItem,
  RoleAssignmentMap,
  RoleBranchOption,
  RoleListFilterParams,
  RoleSummary,
  UpdateModulePayload,
} from '../types';

function extractErrorMessage(error: unknown, fallback: string): string {
  if (isSmsApiError(error)) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}

function hydrateModules(
  templateModules: ModulePermissionGroup[],
  directModules: ModulePermissionGroup[] | undefined,
  backendAssignments: BackendRolePermissionAssignment[] | undefined,
): ModulePermissionGroup[] {
  const sourceModules =
    directModules && directModules.length > 0 ? directModules : templateModules;

  if (sourceModules.length === 0 && backendAssignments && backendAssignments.length > 0) {
    // Fallback: synthesize module groups directly from assignments if template isn't loaded yet
    const byMod = new Map<string, ModulePermissionGroup>();
    for (const assign of backendAssignments) {
      let group = byMod.get(assign.moduleCode);
      if (!group) {
        group = {
          moduleCode: assign.moduleCode,
          moduleLabel: assign.moduleLabel || assign.moduleCode,
          permissions: [],
        };
        byMod.set(assign.moduleCode, group);
      }
      group.permissions.push({
        key: assign.permissionKey,
        permissionKey: assign.permissionKey,
        label: assign.label || assign.permissionKey,
        action: assign.action || 'view',
        description: assign.description ?? null,
        granted: true,
        branchScope: assign.scope,
        branchIds: assign.restrictedBranches?.map((b) => b.branchId) ?? [],
      });
    }
    return Array.from(byMod.values());
  }

  if (!backendAssignments || backendAssignments.length === 0) {
    return sourceModules;
  }

  const assignmentByKey = new Map<string, BackendRolePermissionAssignment>();
  for (const assign of backendAssignments) {
    assignmentByKey.set(assign.permissionKey, assign);
  }

  return sourceModules.map((mod) => ({
    ...mod,
    permissions: mod.permissions.map((perm) => {
      const matched = assignmentByKey.get(perm.key);
      if (!matched) {
        return {
          ...perm,
          granted: false,
          branchScope: perm.branchScope ?? 'all_branches',
          branchIds: perm.branchIds ?? [],
        };
      }
      return {
        ...perm,
        granted: true,
        branchScope: matched.scope ?? 'all_branches',
        branchIds: matched.restrictedBranches?.map((b) => b.branchId) ?? [],
      };
    }),
  }));
}

function buildAssignmentsFromModules(
  modules: ModulePermissionGroup[],
  backendAssignments?: BackendRolePermissionAssignment[],
): RoleAssignmentMap {
  const assignmentByKey = new Map<string, BackendRolePermissionAssignment>();
  for (const assign of backendAssignments ?? []) {
    assignmentByKey.set(assign.permissionKey, assign);
  }

  const next: RoleAssignmentMap = {};
  for (const mod of modules) {
    for (const perm of mod.permissions) {
      const matched = assignmentByKey.get(perm.key);
      if (matched) {
        next[perm.key] = {
          granted: true,
          branchScope: matched.scope ?? 'all_branches',
          branchIds: matched.restrictedBranches?.map((b) => b.branchId) ?? [],
        };
      } else {
        next[perm.key] = {
          granted: Boolean(perm.granted),
          branchScope: perm.branchScope ?? 'all_branches',
          branchIds: Array.isArray(perm.branchIds) ? [...perm.branchIds] : [],
        };
      }
    }
  }
  return next;
}

function serializeAssignments(map: RoleAssignmentMap): string {
  const entries = Object.keys(map)
    .sort()
    .map((key) => {
      const entry = map[key];
      return {
        key,
        granted: Boolean(entry?.granted),
        branchScope: entry?.branchScope ?? 'all_branches',
        branchIds: [...(entry?.branchIds ?? [])].sort(),
      };
    });
  return JSON.stringify(entries);
}

function buildPayloadFromAssignments(assignments: RoleAssignmentMap): PermissionAssignmentInput[] {
  const payload: PermissionAssignmentInput[] = [];
  for (const [permissionKey, state] of Object.entries(assignments)) {
    if (!state.granted) continue;
    payload.push({
      permissionKey,
      scope: state.branchScope || 'all_branches',
      restrictedBranchIds:
        state.branchScope === 'restricted_branches' ? state.branchIds : [],
    });
  }
  return payload;
}

function applyTogglePermission(
  prev: RoleAssignmentMap,
  modules: ModulePermissionGroup[],
  moduleCode: string,
  permKey: string,
  permAction: string,
): RoleAssignmentMap {
  const current = prev[permKey];
  const willGrant = !(current?.granted ?? false);
  const next: RoleAssignmentMap = { ...prev };

  const targetModule = modules.find((m) => m.moduleCode === moduleCode);
  const modulePerms = targetModule?.permissions ?? [];

  const isViewGate =
    (permAction === 'view' && moduleCode !== 'staff') || permKey === 'staff.view';

  if (!willGrant && isViewGate) {
    // View-dependency: revoking module view revokes all dependent actions in that module
    for (const p of modulePerms) {
      const existing = next[p.key];
      next[p.key] = {
        granted: false,
        branchScope: existing?.branchScope ?? 'all_branches',
        branchIds: existing?.branchIds ?? [],
      };
    }
    return next;
  }

  // Toggle requested permission
  const prevState = next[permKey];
  next[permKey] = {
    granted: willGrant,
    branchScope: prevState?.branchScope ?? 'all_branches',
    branchIds: prevState?.branchIds ?? [],
  };

  // Non-view action granted -> auto-grant module's `.view` gate
  if (willGrant && permAction !== 'view') {
    const viewPerm = modulePerms.find(
      (p) => p.key === `${moduleCode}.view` || (moduleCode !== 'staff' && p.action === 'view'),
    );
    if (viewPerm && !next[viewPerm.key]?.granted) {
      const existingView = next[viewPerm.key];
      next[viewPerm.key] = {
        granted: true,
        branchScope: existingView?.branchScope ?? 'all_branches',
        branchIds: existingView?.branchIds ?? [],
      };
    }
  }

  return next;
}

function applyModuleBulkSelection(
  prev: RoleAssignmentMap,
  modules: ModulePermissionGroup[],
  moduleCode: string,
  granted: boolean,
): RoleAssignmentMap {
  const next = { ...prev };
  const targetModule = modules.find((m) => m.moduleCode === moduleCode);
  if (!targetModule) return next;

  for (const p of targetModule.permissions) {
    const existing = next[p.key];
    next[p.key] = {
      granted,
      branchScope: existing?.branchScope ?? 'all_branches',
      branchIds: existing?.branchIds ?? [],
    };
  }
  return next;
}

function applyModuleKeysSelection(
  prev: RoleAssignmentMap,
  modules: ModulePermissionGroup[],
  moduleCode: string,
  keys: readonly string[],
  granted: boolean,
): RoleAssignmentMap {
  const next = { ...prev };
  const keySet = new Set(keys);
  const targetModule = modules.find((m) => m.moduleCode === moduleCode);
  if (!targetModule) return next;

  const isRevokingViewGate =
    !granted && (keySet.has(`${moduleCode}.view`) || keySet.has('staff.view'));

  if (isRevokingViewGate) {
    return applyModuleBulkSelection(prev, modules, moduleCode, false);
  }

  for (const p of targetModule.permissions) {
    if (!keySet.has(p.key)) continue;
    const existing = next[p.key];
    next[p.key] = {
      granted,
      branchScope: existing?.branchScope ?? 'all_branches',
      branchIds: existing?.branchIds ?? [],
    };
  }

  if (granted) {
    const viewPerm = targetModule.permissions.find(
      (p) => p.key === `${moduleCode}.view` || (moduleCode !== 'staff' && p.action === 'view'),
    );
    if (viewPerm && !next[viewPerm.key]?.granted) {
      const existingView = next[viewPerm.key];
      next[viewPerm.key] = {
        granted: true,
        branchScope: existingView?.branchScope ?? 'all_branches',
        branchIds: existingView?.branchIds ?? [],
      };
    }
  }

  return next;
}

function applyGlobalBulkSelection(
  prev: RoleAssignmentMap,
  modules: ModulePermissionGroup[],
  granted: boolean,
): RoleAssignmentMap {
  const next = { ...prev };
  for (const mod of modules) {
    for (const p of mod.permissions) {
      const existing = next[p.key];
      next[p.key] = {
        granted,
        branchScope: existing?.branchScope ?? 'all_branches',
        branchIds: existing?.branchIds ?? [],
      };
    }
  }
  return next;
}

function applyModuleBranchScope(
  prev: RoleAssignmentMap,
  modules: ModulePermissionGroup[],
  moduleCode: string,
  branchScope: BranchScope,
  branchIds?: string[],
): RoleAssignmentMap {
  const next = { ...prev };
  const targetModule = modules.find((m) => m.moduleCode === moduleCode);
  if (!targetModule) return next;

  for (const p of targetModule.permissions) {
    const existing = next[p.key] ?? {
      granted: Boolean(p.granted),
      branchScope: 'all_branches',
      branchIds: [],
    };
    next[p.key] = {
      ...existing,
      branchScope,
      branchIds:
        branchScope === 'restricted_branches'
          ? branchIds ?? existing.branchIds ?? []
          : [],
    };
  }
  return next;
}

function applyToggleRestrictedBranch(
  prev: RoleAssignmentMap,
  modules: ModulePermissionGroup[],
  moduleCode: string,
  branchId: string,
): RoleAssignmentMap {
  const next = { ...prev };
  const targetModule = modules.find((m) => m.moduleCode === moduleCode);
  if (!targetModule) return next;

  // Determine current module branch set from first permission in module
  const sample = targetModule.permissions[0] ? next[targetModule.permissions[0].key] : undefined;
  const currentIds = new Set(sample?.branchIds ?? []);
  if (currentIds.has(branchId)) {
    currentIds.delete(branchId);
  } else {
    currentIds.add(branchId);
  }
  const updatedIds = Array.from(currentIds);

  for (const p of targetModule.permissions) {
    const existing = next[p.key] ?? {
      granted: Boolean(p.granted),
      branchScope: 'restricted_branches',
      branchIds: [],
    };
    next[p.key] = {
      ...existing,
      branchScope: 'restricted_branches',
      branchIds: updatedIds,
    };
  }
  return next;
}

function findInvalidRestrictedModules(
  assignments: RoleAssignmentMap,
  modules: ModulePermissionGroup[],
): string[] {
  const invalid: string[] = [];
  for (const mod of modules) {
    const hasRestrictedGranted = mod.permissions.some((p) => {
      const state = assignments[p.key];
      return (
        Boolean(state?.granted) &&
        state?.branchScope === 'restricted_branches' &&
        (state.branchIds?.length ?? 0) === 0
      );
    });
    if (hasRestrictedGranted) {
      invalid.push(mod.moduleLabel || mod.moduleCode);
    }
  }
  return invalid;
}

// ============================================================================
// Hook 1: Full Role Catalog + Interactive Permission Matrix (`useRoleList`)
// ============================================================================

export interface UseRoleListOptions {
  superAdminMode?: boolean;
  organizationId?: string;
}

export function useRoleList(options: UseRoleListOptions = {}) {
  const { superAdminMode = true, organizationId } = options;
  const showToast = useUiStore((s) => s.showToast);

  const [roleSearch, setRoleSearch] = useState('');
  const [roleTypeFilter, setRoleTypeFilter] = useState<'all' | 'system' | 'custom'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);

  const [draftState, setDraftState] = useState<{
    roleId: string;
    version: string | null;
    map: RoleAssignmentMap;
  } | null>(null);
  const [concurrencyError, setConcurrencyError] = useState<string | null>(null);

  const filters: RoleListFilterParams = useMemo(
    () => ({
      search: roleSearch.trim() || undefined,
      roleType: roleTypeFilter,
      status: statusFilter,
      organizationId: organizationId || undefined,
      page: 1,
      limit: 100,
    }),
    [organizationId, roleSearch, roleTypeFilter, statusFilter],
  );

  const rolesQuery = useQuery({
    queryKey: queryKeys.roles.list({ ...filters, superAdminMode }),
    queryFn: () => rolePermissionApi.listRoles(filters, superAdminMode),
  });

  const roles: RoleSummary[] = useMemo(
    () => rolesQuery.data?.roles ?? [],
    [rolesQuery.data?.roles],
  );

  const effectiveRoleId = useMemo(() => {
    if (selectedRoleId && roles.some((r) => r.id === selectedRoleId)) {
      return selectedRoleId;
    }
    return roles[0]?.id ?? null;
  }, [roles, selectedRoleId]);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === effectiveRoleId) ?? null,
    [effectiveRoleId, roles],
  );

  const matrixTemplateQuery = useQuery({
    queryKey: queryKeys.permissions.matrixTemplate(),
    queryFn: () => rolePermissionApi.getMatrixTemplate(),
    staleTime: 5 * 60 * 1000,
  });

  const permissionsQuery = useQuery({
    queryKey: queryKeys.roles.permissions(effectiveRoleId ?? 'none'),
    queryFn: () => rolePermissionApi.getRolePermissions(effectiveRoleId!, superAdminMode),
    enabled: Boolean(effectiveRoleId),
  });

  const branchesQuery = useQuery({
    queryKey: queryKeys.roles.metaBranches(selectedRole?.organizationId ?? organizationId ?? null),
    queryFn: () =>
      rolePermissionApi.getBranches(selectedRole?.organizationId ?? organizationId ?? undefined),
  });

  const modules: ModulePermissionGroup[] = useMemo(
    () =>
      hydrateModules(
        matrixTemplateQuery.data ?? [],
        permissionsQuery.data?.modules,
        permissionsQuery.data?.assignments,
      ),
    [
      matrixTemplateQuery.data,
      permissionsQuery.data?.assignments,
      permissionsQuery.data?.modules,
    ],
  );

  const branches: RoleBranchOption[] = useMemo(
    () => branchesQuery.data ?? [],
    [branchesQuery.data],
  );

  const versionToken = permissionsQuery.data?.versionToken ?? null;

  const baseAssignments = useMemo(
    () => buildAssignmentsFromModules(modules, permissionsQuery.data?.assignments),
    [modules, permissionsQuery.data?.assignments],
  );

  const baselineSnapshot = useMemo(
    () => serializeAssignments(baseAssignments),
    [baseAssignments],
  );

  const assignments = useMemo(() => {
    if (
      draftState &&
      draftState.roleId === effectiveRoleId &&
      draftState.version === versionToken
    ) {
      return draftState.map;
    }
    return baseAssignments;
  }, [baseAssignments, draftState, effectiveRoleId, versionToken]);

  const updateDraft = useCallback(
    (updater: (prev: RoleAssignmentMap) => RoleAssignmentMap) => {
      if (!effectiveRoleId) return;
      setDraftState((prevDraft) => {
        const current =
          prevDraft &&
          prevDraft.roleId === effectiveRoleId &&
          prevDraft.version === versionToken
            ? prevDraft.map
            : baseAssignments;
        return {
          roleId: effectiveRoleId,
          version: versionToken,
          map: updater(current),
        };
      });
    },
    [baseAssignments, effectiveRoleId, versionToken],
  );

  const isDirty = useMemo(() => {
    return serializeAssignments(assignments) !== baselineSnapshot;
  }, [assignments, baselineSnapshot]);

  const selectedCount = useMemo(
    () => Object.values(assignments).filter((item) => item.granted).length,
    [assignments],
  );

  const totalAvailableCount = useMemo(
    () => modules.reduce((acc, mod) => acc + mod.permissions.length, 0),
    [modules],
  );

  const isActionGranted = useCallback(
    (permKey: string) => Boolean(assignments[permKey]?.granted),
    [assignments],
  );

  const togglePermission = useCallback(
    (moduleCode: string, permKey: string, permAction: string) => {
      updateDraft((prev) =>
        applyTogglePermission(prev, modules, moduleCode, permKey, permAction),
      );
    },
    [modules, updateDraft],
  );

  const selectAllInModule = useCallback(
    (moduleCode: string) => {
      updateDraft((prev) => applyModuleBulkSelection(prev, modules, moduleCode, true));
    },
    [modules, updateDraft],
  );

  const deselectAllInModule = useCallback(
    (moduleCode: string) => {
      updateDraft((prev) => applyModuleBulkSelection(prev, modules, moduleCode, false));
    },
    [modules, updateDraft],
  );

  const setModuleKeysGranted = useCallback(
    (moduleCode: string, keys: readonly string[], granted: boolean) => {
      updateDraft((prev) => applyModuleKeysSelection(prev, modules, moduleCode, keys, granted));
    },
    [modules, updateDraft],
  );

  const selectAllGlobal = useCallback(() => {
    updateDraft((prev) => applyGlobalBulkSelection(prev, modules, true));
  }, [modules, updateDraft]);

  const deselectAllGlobal = useCallback(() => {
    updateDraft((prev) => applyGlobalBulkSelection(prev, modules, false));
  }, [modules, updateDraft]);

  const setModuleBranchScope = useCallback(
    (moduleCode: string, branchScope: BranchScope, branchIds?: string[]) => {
      updateDraft((prev) =>
        applyModuleBranchScope(prev, modules, moduleCode, branchScope, branchIds),
      );
    },
    [modules, updateDraft],
  );

  const toggleModuleRestrictedBranch = useCallback(
    (moduleCode: string, branchId: string) => {
      updateDraft((prev) =>
        applyToggleRestrictedBranch(prev, modules, moduleCode, branchId),
      );
    },
    [modules, updateDraft],
  );

  const discardChanges = useCallback(() => {
    setDraftState(null);
    setConcurrencyError(null);
  }, []);

  const selectRole = useCallback((roleId: string | null) => {
    setDraftState(null);
    setConcurrencyError(null);
    setSelectedRoleId(roleId);
  }, []);

  const savePermissionsMutation = useMutation({
    mutationFn: async () => {
      if (!effectiveRoleId) {
        throw new Error('No role selected');
      }
      const invalidModules = findInvalidRestrictedModules(assignments, modules);
      if (invalidModules.length > 0) {
        throw new Error(
          `Select at least 1 branch for restricted scope in: ${invalidModules.join(', ')}`,
        );
      }

      return rolePermissionApi.assignRolePermissions(
        effectiveRoleId,
        {
          permissions: buildPayloadFromAssignments(assignments),
          expectedUpdatedAt: versionToken,
        },
        superAdminMode,
      );
    },
    onSuccess: async (updated) => {
      if (effectiveRoleId && (updated?.modules?.length || updated?.assignments)) {
        queryClient.setQueryData(queryKeys.roles.permissions(effectiveRoleId), updated);
      }
      setDraftState(null);
      setConcurrencyError(null);
      await invalidateRolePermissionQueries(effectiveRoleId);
      await syncCurrentUserPermissions();
      showToast({
        variant: 'success',
        message: 'Role permissions updated successfully.',
      });
    },
    onError: (err) => {
      if (
        isSmsApiError(err) &&
        (err.statusCode === 409 || err.code === 'CONCURRENCY_CONFLICT')
      ) {
        setConcurrencyError(
          err.message ||
            'Permissions were modified by another administrator. Reload latest matrix to resolve.',
        );
      }
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to save role permissions.'),
      });
    },
  });

  const createRoleMutation = useMutation({
    mutationFn: (payload: CreateRolePayload) => rolePermissionApi.createRole(payload, superAdminMode),
    onSuccess: async (created) => {
      await invalidateRolePermissionQueries();
      if (created?.id) {
        setSelectedRoleId(created.id);
      }
      showToast({
        variant: 'success',
        message: `Role "${created.name}" created.`,
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to create role.'),
      });
    },
  });

  const deleteRoleMutation = useMutation({
    mutationFn: (roleId: string) => rolePermissionApi.deleteRole(roleId, superAdminMode),
    onSuccess: async (_, deletedId) => {
      await invalidateRolePermissionQueries();
      if (selectedRoleId === deletedId) {
        setSelectedRoleId(null);
      }
      showToast({
        variant: 'success',
        message: 'Custom role deleted.',
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to delete role.'),
      });
    },
  });

  const createModuleMutation = useMutation({
    mutationFn: (payload: CreateModulePayload) => rolePermissionApi.createModule(payload),
    onSuccess: async (res) => {
      await invalidateRolePermissionQueries(effectiveRoleId);
      showToast({
        variant: 'success',
        message: res?.message || 'Permission module created.',
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to create module.'),
      });
    },
  });

  const updateModuleMutation = useMutation({
    mutationFn: ({ moduleCode, payload }: { moduleCode: string; payload: UpdateModulePayload }) =>
      rolePermissionApi.updateModule(moduleCode, payload),
    onSuccess: async (res) => {
      await invalidateRolePermissionQueries(effectiveRoleId);
      showToast({
        variant: 'success',
        message: res?.message || 'Module updated.',
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to update module.'),
      });
    },
  });

  const deleteModuleMutation = useMutation({
    mutationFn: (moduleCode: string) => rolePermissionApi.deleteModule(moduleCode),
    onSuccess: async (res) => {
      await invalidateRolePermissionQueries(effectiveRoleId);
      showToast({
        variant: 'success',
        message: res?.message || 'Module deleted.',
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to delete module.'),
      });
    },
  });

  return {
    roles,
    selectedRole,
    selectedRoleId: effectiveRoleId,
    setSelectedRoleId: selectRole,
    roleSearch,
    setRoleSearch,
    roleTypeFilter,
    setRoleTypeFilter,
    statusFilter,
    setStatusFilter,
    isLoadingRoles: rolesQuery.isLoading,
    isRefetchingRoles: rolesQuery.isRefetching,
    rolesError: rolesQuery.error ? extractErrorMessage(rolesQuery.error, 'Unable to load roles') : null,
    refetchRoles: rolesQuery.refetch,

    modules,
    branches,
    assignments,
    versionToken,
    isLoadingMatrix:
      matrixTemplateQuery.isLoading || permissionsQuery.isLoading || permissionsQuery.isFetching,
    matrixError: permissionsQuery.error
      ? extractErrorMessage(permissionsQuery.error, 'Unable to load permission matrix')
      : null,
    concurrencyError,
    refetchMatrix: permissionsQuery.refetch,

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

    savePermissions: savePermissionsMutation.mutateAsync,
    isSaving: savePermissionsMutation.isPending,
    createRole: createRoleMutation.mutateAsync,
    isCreatingRole: createRoleMutation.isPending,
    deleteRole: deleteRoleMutation.mutateAsync,
    isDeletingRole: deleteRoleMutation.isPending,
    createModule: createModuleMutation.mutateAsync,
    isCreatingModule: createModuleMutation.isPending,
    updateModule: updateModuleMutation.mutateAsync,
    isUpdatingModule: updateModuleMutation.isPending,
    deleteModule: deleteModuleMutation.mutateAsync,
    isDeletingModule: deleteModuleMutation.isPending,
  };
}

// ============================================================================
// Hook 2: Standalone Single-Role Matrix (`useRolePermissions`)
// ============================================================================

export function useRolePermissions(roleId: string | undefined, superAdminMode = true) {
  const showToast = useUiStore((s) => s.showToast);

  const [draftState, setDraftState] = useState<{
    roleId: string;
    version: string | null;
    map: RoleAssignmentMap;
  } | null>(null);
  const [concurrencyError, setConcurrencyError] = useState<string | null>(null);

  const matrixTemplateQuery = useQuery({
    queryKey: queryKeys.permissions.matrixTemplate(),
    queryFn: () => rolePermissionApi.getMatrixTemplate(),
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(roleId),
  });

  const permissionsQuery = useQuery({
    queryKey: queryKeys.roles.permissions(roleId ?? 'none'),
    queryFn: () => rolePermissionApi.getRolePermissions(roleId!, superAdminMode),
    enabled: Boolean(roleId),
  });

  const role = permissionsQuery.data?.role ?? null;
  const modules = useMemo(
    () =>
      hydrateModules(
        matrixTemplateQuery.data ?? [],
        permissionsQuery.data?.modules,
        permissionsQuery.data?.assignments,
      ),
    [
      matrixTemplateQuery.data,
      permissionsQuery.data?.assignments,
      permissionsQuery.data?.modules,
    ],
  );

  const branchesQuery = useQuery({
    queryKey: queryKeys.roles.metaBranches(role?.organizationId ?? null),
    queryFn: () => rolePermissionApi.getBranches(role?.organizationId ?? undefined),
    enabled: Boolean(roleId),
  });

  const versionToken = permissionsQuery.data?.versionToken ?? null;
  const baseAssignments = useMemo(
    () => buildAssignmentsFromModules(modules, permissionsQuery.data?.assignments),
    [modules, permissionsQuery.data?.assignments],
  );
  const baselineSnapshot = useMemo(() => serializeAssignments(baseAssignments), [baseAssignments]);

  const assignments = useMemo(() => {
    if (draftState && draftState.roleId === roleId && draftState.version === versionToken) {
      return draftState.map;
    }
    return baseAssignments;
  }, [baseAssignments, draftState, roleId, versionToken]);

  const updateDraft = useCallback(
    (updater: (prev: RoleAssignmentMap) => RoleAssignmentMap) => {
      if (!roleId) return;
      setDraftState((prevDraft) => {
        const current =
          prevDraft && prevDraft.roleId === roleId && prevDraft.version === versionToken
            ? prevDraft.map
            : baseAssignments;
        return {
          roleId,
          version: versionToken,
          map: updater(current),
        };
      });
    },
    [baseAssignments, roleId, versionToken],
  );

  const isDirty = useMemo(
    () => serializeAssignments(assignments) !== baselineSnapshot,
    [assignments, baselineSnapshot],
  );

  const selectedCount = useMemo(
    () => Object.values(assignments).filter((item) => item.granted).length,
    [assignments],
  );

  const totalAvailableCount = useMemo(
    () => modules.reduce((acc, mod) => acc + mod.permissions.length, 0),
    [modules],
  );

  const isActionGranted = useCallback(
    (permKey: string) => Boolean(assignments[permKey]?.granted),
    [assignments],
  );

  const togglePermission = useCallback(
    (moduleCode: string, permKey: string, permAction: string) => {
      updateDraft((prev) =>
        applyTogglePermission(prev, modules, moduleCode, permKey, permAction),
      );
    },
    [modules, updateDraft],
  );

  const selectAllInModule = useCallback(
    (moduleCode: string) => {
      updateDraft((prev) => applyModuleBulkSelection(prev, modules, moduleCode, true));
    },
    [modules, updateDraft],
  );

  const deselectAllInModule = useCallback(
    (moduleCode: string) => {
      updateDraft((prev) => applyModuleBulkSelection(prev, modules, moduleCode, false));
    },
    [modules, updateDraft],
  );

  const setModuleKeysGranted = useCallback(
    (moduleCode: string, keys: readonly string[], granted: boolean) => {
      updateDraft((prev) => applyModuleKeysSelection(prev, modules, moduleCode, keys, granted));
    },
    [modules, updateDraft],
  );

  const setModuleBranchScope = useCallback(
    (moduleCode: string, branchScope: BranchScope, branchIds?: string[]) => {
      updateDraft((prev) =>
        applyModuleBranchScope(prev, modules, moduleCode, branchScope, branchIds),
      );
    },
    [modules, updateDraft],
  );

  const toggleModuleRestrictedBranch = useCallback(
    (moduleCode: string, branchId: string) => {
      updateDraft((prev) =>
        applyToggleRestrictedBranch(prev, modules, moduleCode, branchId),
      );
    },
    [modules, updateDraft],
  );

  const discardChanges = useCallback(() => {
    setDraftState(null);
    setConcurrencyError(null);
  }, []);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!roleId) throw new Error('Missing role ID');
      const invalidModules = findInvalidRestrictedModules(assignments, modules);
      if (invalidModules.length > 0) {
        throw new Error(
          `Select at least 1 branch for restricted scope in: ${invalidModules.join(', ')}`,
        );
      }
      return rolePermissionApi.assignRolePermissions(
        roleId,
        {
          permissions: buildPayloadFromAssignments(assignments),
          expectedUpdatedAt: versionToken,
        },
        superAdminMode,
      );
    },
    onSuccess: async (updated) => {
      if (roleId && (updated?.modules?.length || updated?.assignments)) {
        queryClient.setQueryData(queryKeys.roles.permissions(roleId), updated);
      }
      setDraftState(null);
      setConcurrencyError(null);
      await invalidateRolePermissionQueries(roleId);
      await syncCurrentUserPermissions();
      showToast({
        variant: 'success',
        message: 'Permissions saved successfully.',
      });
    },
    onError: (err) => {
      if (
        isSmsApiError(err) &&
        (err.statusCode === 409 || err.code === 'CONCURRENCY_CONFLICT')
      ) {
        setConcurrencyError(
          err.message ||
            'Another user updated this role while you were editing. Reload to see latest permissions.',
        );
      }
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to save role permissions.'),
      });
    },
  });

  return {
    role,
    modules,
    branches: branchesQuery.data ?? [],
    assignments,
    isLoading: matrixTemplateQuery.isLoading || permissionsQuery.isLoading,
    error: permissionsQuery.error
      ? extractErrorMessage(permissionsQuery.error, 'Unable to load role permissions')
      : null,
    concurrencyError,
    isDirty,
    selectedCount,
    totalAvailableCount,
    isActionGranted,
    togglePermission,
    selectAllInModule,
    deselectAllInModule,
    setModuleKeysGranted,
    setModuleBranchScope,
    toggleModuleRestrictedBranch,
    discardChanges,
    savePermissions: saveMutation.mutateAsync,
    isSaving: saveMutation.isPending,
    reload: permissionsQuery.refetch,
  };
}

// ============================================================================
// Hook 3: Permission Catalog (`usePermissionCatalog`)
// ============================================================================

export function usePermissionCatalog() {
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [includeLegacy, setIncludeLegacy] = useState<boolean>(false);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  const catalogQuery = useQuery({
    queryKey: queryKeys.permissions.catalog({ includeLegacy }),
    queryFn: () => rolePermissionApi.listPermissions({ includeLegacy }),
  });

  const allPermissions: PermissionCatalogItem[] = useMemo(
    () => catalogQuery.data ?? [],
    [catalogQuery.data],
  );

  const availableModules = useMemo(() => {
    const map = new Map<string, string>();
    for (const perm of allPermissions) {
      if (!map.has(perm.moduleCode)) {
        map.set(perm.moduleCode, perm.moduleLabel || perm.moduleCode);
      }
    }
    return Array.from(map.entries()).map(([code, label]) => ({ code, label }));
  }, [allPermissions]);

  const filteredPermissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allPermissions.filter((perm) => {
      if (moduleFilter !== 'all' && perm.moduleCode !== moduleFilter) return false;
      if (actionFilter !== 'all' && perm.action !== actionFilter) return false;
      if (!q) return true;
      return (
        perm.permissionKey.toLowerCase().includes(q) ||
        perm.label.toLowerCase().includes(q) ||
        (perm.description ?? '').toLowerCase().includes(q) ||
        perm.moduleCode.toLowerCase().includes(q) ||
        (perm.moduleLabel ?? '').toLowerCase().includes(q)
      );
    });
  }, [actionFilter, allPermissions, moduleFilter, search]);

  const groupedModules = useMemo(() => {
    const groups = new Map<
      string,
      { moduleCode: string; moduleLabel: string; permissions: PermissionCatalogItem[] }
    >();
    for (const perm of filteredPermissions) {
      const existing = groups.get(perm.moduleCode);
      if (existing) {
        existing.permissions.push(perm);
      } else {
        groups.set(perm.moduleCode, {
          moduleCode: perm.moduleCode,
          moduleLabel: perm.moduleLabel || perm.moduleCode,
          permissions: [perm],
        });
      }
    }
    return Array.from(groups.values());
  }, [filteredPermissions]);

  const toggleModule = useCallback((moduleCode: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [moduleCode]: !(prev[moduleCode] ?? true),
    }));
  }, []);

  const expandAll = useCallback(() => {
    const next: Record<string, boolean> = {};
    for (const grp of groupedModules) {
      next[grp.moduleCode] = true;
    }
    setExpandedModules(next);
  }, [groupedModules]);

  const collapseAll = useCallback(() => {
    const next: Record<string, boolean> = {};
    for (const grp of groupedModules) {
      next[grp.moduleCode] = false;
    }
    setExpandedModules(next);
  }, [groupedModules]);

  return {
    permissions: filteredPermissions,
    totalCount: allPermissions.length,
    filteredCount: filteredPermissions.length,
    groupedModules,
    availableModules,
    search,
    setSearch,
    moduleFilter,
    setModuleFilter,
    actionFilter,
    setActionFilter,
    includeLegacy,
    setIncludeLegacy,
    expandedModules,
    toggleModule,
    expandAll,
    collapseAll,
    isLoading: catalogQuery.isLoading,
    error: catalogQuery.error
      ? extractErrorMessage(catalogQuery.error, 'Unable to load permission catalog')
      : null,
    refetch: catalogQuery.refetch,
  };
}

// ============================================================================
// Hook 4: Staff Permission Overrides (`useStaffOverrides`)
// ============================================================================

export function useStaffOverrides(initialStaffId = '') {
  const showToast = useUiStore((s) => s.showToast);
  const [activeStaffId, setActiveStaffId] = useState(initialStaffId.trim());

  const overridesQuery = useQuery({
    queryKey: queryKeys.staffOverrides.list(activeStaffId || 'none'),
    queryFn: () => rolePermissionApi.getStaffOverrides(activeStaffId),
    enabled: Boolean(activeStaffId),
  });

  const effectiveQuery = useQuery({
    queryKey: queryKeys.staffOverrides.effective(activeStaffId || 'none'),
    queryFn: () => rolePermissionApi.getEffectivePermissions(activeStaffId),
    enabled: Boolean(activeStaffId),
  });

  const branchesQuery = useQuery({
    queryKey: queryKeys.roles.metaBranches(
      overridesQuery.data?.staff?.organizationId ?? null,
    ),
    queryFn: () =>
      rolePermissionApi.getBranches(overridesQuery.data?.staff?.organizationId ?? undefined),
    enabled: Boolean(activeStaffId),
  });

  const catalogQuery = useQuery({
    queryKey: queryKeys.permissions.catalog({ includeLegacy: false }),
    queryFn: () => rolePermissionApi.listPermissions({ includeLegacy: false }),
  });

  const lookupStaff = useCallback((staffIdOrCode: string) => {
    const trimmed = staffIdOrCode.trim();
    if (!trimmed) return;
    setActiveStaffId(trimmed);
  }, []);

  const createOverrideMutation = useMutation({
    mutationFn: (payload: Omit<CreateStaffOverridePayload, 'staffId'>) => {
      const targetId = overridesQuery.data?.staff?.id || activeStaffId;
      if (!targetId) throw new Error('Select a staff member first.');
      return rolePermissionApi.createStaffOverride(targetId, {
        ...payload,
        staffId: targetId,
      });
    },
    onSuccess: async () => {
      await invalidateStaffOverrideQueries(activeStaffId);
      await syncCurrentUserPermissions();
      showToast({
        variant: 'success',
        message: 'Staff permission override added.',
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to add permission override.'),
      });
    },
  });

  const deleteOverrideMutation = useMutation({
    mutationFn: (overrideId: string) => {
      const targetId = overridesQuery.data?.staff?.id || activeStaffId;
      if (!targetId) throw new Error('Staff context missing.');
      return rolePermissionApi.deleteStaffOverride(targetId, overrideId);
    },
    onSuccess: async () => {
      await invalidateStaffOverrideQueries(activeStaffId);
      await syncCurrentUserPermissions();
      showToast({
        variant: 'success',
        message: 'Permission override revoked.',
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        message: extractErrorMessage(err, 'Failed to revoke permission override.'),
      });
    },
  });

  return {
    activeStaffId,
    lookupStaff,
    staff: overridesQuery.data?.staff ?? effectiveQuery.data?.staff ?? null,
    overrides: overridesQuery.data?.overrides ?? [],
    effectivePermissions: effectiveQuery.data?.effectivePermissions ?? [],
    resolvedCount:
      effectiveQuery.data?.resolvedCount ??
      effectiveQuery.data?.effectivePermissions?.length ??
      0,
    branches: branchesQuery.data ?? [],
    availablePermissions: catalogQuery.data ?? [],
    isLoading:
      (Boolean(activeStaffId) && (overridesQuery.isLoading || effectiveQuery.isLoading)) ||
      (Boolean(activeStaffId) && (overridesQuery.isFetching || effectiveQuery.isFetching)),
    error: overridesQuery.error
      ? extractErrorMessage(overridesQuery.error, 'Staff lookup failed')
      : effectiveQuery.error
        ? extractErrorMessage(effectiveQuery.error, 'Failed to resolve effective permissions')
        : null,
    createOverride: createOverrideMutation.mutateAsync,
    isCreatingOverride: createOverrideMutation.isPending,
    deleteOverride: deleteOverrideMutation.mutateAsync,
    isDeletingOverride: deleteOverrideMutation.isPending,
    refetch: async () => {
      if (!activeStaffId) return;
      await Promise.all([overridesQuery.refetch(), effectiveQuery.refetch()]);
    },
  };
}
