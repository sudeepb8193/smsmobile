import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  AssignRolePermissionsPayload,
  CreateModulePayload,
  CreateRolePayload,
  CreateStaffOverridePayload,
  EffectivePermissionItem,
  ModulePermissionGroup,
  PermissionCatalogFilters,
  PermissionCatalogItem,
  RoleBranchOption,
  RoleListFilterParams,
  RoleListResponse,
  RolePermissionsResponse,
  RoleSummary,
  StaffEffectivePermissionsResponse,
  StaffOverrideItem,
  StaffOverridesResponse,
  StaffOverrideTargetInfo,
  UpdateModulePayload,
  UpdateRolePayload,
} from '../types';

function cleanParams<T extends object>(params: T): Record<string, string | number | boolean> {
  const result: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      result[key] = value as string | number | boolean;
    }
  }
  return result;
}

function normalizeRoleListResponse(raw: unknown): RoleListResponse {
  if (Array.isArray(raw)) {
    return { roles: raw as RoleSummary[] };
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const nested = obj.data && typeof obj.data === 'object' ? (obj.data as Record<string, unknown>) : null;
    const roles =
      (Array.isArray(obj.roles) ? obj.roles : null) ??
      (Array.isArray(obj.items) ? obj.items : null) ??
      (nested && Array.isArray(nested.roles) ? nested.roles : null) ??
      (Array.isArray(obj.data) ? obj.data : null) ??
      [];
    const pagination =
      (obj.pagination as RoleListResponse['pagination']) ??
      (obj.meta as RoleListResponse['pagination']) ??
      (nested?.pagination as RoleListResponse['pagination']);
    return {
      roles: roles as RoleSummary[],
      pagination,
    };
  }
  return { roles: [] };
}

function normalizeModuleGroups(rawGroups: unknown): ModulePermissionGroup[] {
  if (!Array.isArray(rawGroups)) return [];
  return rawGroups
    .filter((grp): grp is Record<string, unknown> => Boolean(grp && typeof grp === 'object'))
    .map((grp) => {
      const rawPerms = Array.isArray(grp.permissions) ? grp.permissions : [];
      const permissions = rawPerms
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .map((p) => {
          const resolvedKey =
            (typeof p.key === 'string' && p.key) ||
            (typeof p.permissionKey === 'string' && p.permissionKey) ||
            '';
          return {
            id: typeof p.id === 'string' ? p.id : undefined,
            key: resolvedKey,
            permissionKey: resolvedKey,
            label:
              typeof p.label === 'string' && p.label
                ? p.label
                : resolvedKey || String(p.action ?? ''),
            action: typeof p.action === 'string' ? p.action : 'view',
            description: typeof p.description === 'string' ? p.description : null,
            granted: typeof p.granted === 'boolean' ? p.granted : undefined,
            branchScope:
              typeof p.branchScope === 'string'
                ? (p.branchScope as ModulePermissionGroup['permissions'][number]['branchScope'])
                : undefined,
            branchIds: Array.isArray(p.branchIds) ? (p.branchIds as string[]) : undefined,
            isLegacy: Boolean(p.isLegacy),
          };
        })
        .filter((p) => p.key.length > 0);

      return {
        moduleCode: typeof grp.moduleCode === 'string' ? grp.moduleCode : 'general',
        moduleLabel:
          typeof grp.moduleLabel === 'string' && grp.moduleLabel
            ? grp.moduleLabel
            : typeof grp.moduleCode === 'string'
              ? grp.moduleCode
              : 'Module',
        description: typeof grp.description === 'string' ? grp.description : null,
        permissions,
      };
    });
}

function normalizeRolePermissionsResponse(raw: unknown): RolePermissionsResponse {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const nested =
    obj.data && typeof obj.data === 'object' ? (obj.data as Record<string, unknown>) : obj;

  const rawRole = (nested.role && typeof nested.role === 'object'
    ? nested.role
    : {}) as Record<string, unknown>;

  const role: RoleSummary = {
    id:
      (typeof rawRole.id === 'string' && rawRole.id) ||
      (typeof nested.roleId === 'string' ? nested.roleId : ''),
    name:
      (typeof rawRole.name === 'string' && rawRole.name) ||
      (typeof nested.roleName === 'string' ? nested.roleName : ''),
    slug:
      typeof rawRole.slug === 'string'
        ? rawRole.slug
        : typeof nested.roleSlug === 'string'
          ? nested.roleSlug
          : undefined,
    description: typeof rawRole.description === 'string' ? rawRole.description : null,
    roleType:
      (rawRole.roleType as RoleSummary['roleType']) ??
      (nested.roleType as RoleSummary['roleType']),
    isSystem:
      typeof rawRole.isSystem === 'boolean'
        ? rawRole.isSystem
        : nested.roleType === 'system',
    status:
      (rawRole.status as RoleSummary['status']) ??
      (nested.status as RoleSummary['status']) ??
      'active',
    organizationId:
      typeof rawRole.organizationId === 'string'
        ? rawRole.organizationId
        : typeof nested.organizationId === 'string'
          ? nested.organizationId
          : null,
    updatedAt:
      typeof rawRole.updatedAt === 'string'
        ? rawRole.updatedAt
        : typeof nested.updatedAt === 'string'
          ? nested.updatedAt
          : undefined,
  };

  const modules = normalizeModuleGroups(nested.modules);
  const assignments = Array.isArray(nested.assignments)
    ? (nested.assignments as RolePermissionsResponse['assignments'])
    : undefined;
  const versionToken =
    (typeof nested.versionToken === 'string' ? nested.versionToken : null) ??
    (typeof nested.updatedAt === 'string' ? nested.updatedAt : null) ??
    (typeof role.updatedAt === 'string' ? role.updatedAt : null);

  return {
    role,
    modules,
    assignments,
    versionToken,
    updatedAt: typeof nested.updatedAt === 'string' ? nested.updatedAt : role.updatedAt ?? null,
  };
}

function normalizeBranchesResponse(raw: unknown): RoleBranchOption[] {
  if (Array.isArray(raw)) {
    return raw as RoleBranchOption[];
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const list =
      (Array.isArray(obj.branches) ? obj.branches : null) ??
      (Array.isArray(obj.items) ? obj.items : null) ??
      (Array.isArray(obj.data) ? obj.data : null) ??
      [];
    return list as RoleBranchOption[];
  }
  return [];
}

function normalizePermissionCatalogResponse(raw: unknown): PermissionCatalogItem[] {
  if (Array.isArray(raw)) {
    return raw as PermissionCatalogItem[];
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const nested = obj.data && typeof obj.data === 'object' ? (obj.data as Record<string, unknown>) : null;
    const list =
      (Array.isArray(obj.permissions) ? obj.permissions : null) ??
      (Array.isArray(obj.items) ? obj.items : null) ??
      (nested && Array.isArray(nested.permissions) ? nested.permissions : null) ??
      (Array.isArray(obj.data) ? obj.data : null) ??
      [];
    return list as PermissionCatalogItem[];
  }
  return [];
}

export const rolePermissionApi = {
  // ---------------------------------------------------------------------------
  // Roles (supports both Super Admin & Tenant endpoints cleanly)
  // ---------------------------------------------------------------------------
  async listRoles(params: RoleListFilterParams = {}, superAdmin = true): Promise<RoleListResponse> {
    const url = superAdmin ? API_ENDPOINTS.ROLES.SUPER_ADMIN_LIST : API_ENDPOINTS.ROLES.LIST;
    const raw = await apiClient.get<unknown>(url, { params: cleanParams(params) });
    return normalizeRoleListResponse(raw);
  },

  async getRole(roleId: string, superAdmin = true): Promise<RoleSummary> {
    const url = superAdmin
      ? API_ENDPOINTS.ROLES.SUPER_ADMIN_BY_ID(roleId)
      : API_ENDPOINTS.ROLES.BY_ID(roleId);
    return apiClient.get<RoleSummary>(url);
  },

  async createRole(payload: CreateRolePayload, superAdmin = true): Promise<RoleSummary> {
    const url = superAdmin ? API_ENDPOINTS.ROLES.SUPER_ADMIN_CREATE : API_ENDPOINTS.ROLES.CREATE;
    return apiClient.post<RoleSummary, CreateRolePayload>(url, payload);
  },

  async updateRole(
    roleId: string,
    payload: UpdateRolePayload,
    superAdmin = true,
  ): Promise<RoleSummary> {
    const url = superAdmin
      ? API_ENDPOINTS.ROLES.SUPER_ADMIN_BY_ID(roleId)
      : API_ENDPOINTS.ROLES.BY_ID(roleId);
    return apiClient.put<RoleSummary, UpdateRolePayload>(url, payload);
  },

  async deleteRole(roleId: string, superAdmin = true): Promise<{ message?: string }> {
    const url = superAdmin
      ? API_ENDPOINTS.ROLES.SUPER_ADMIN_BY_ID(roleId)
      : API_ENDPOINTS.ROLES.BY_ID(roleId);
    return apiClient.delete<{ message?: string }>(url);
  },

  async getAffectedUsers(
    roleId: string,
  ): Promise<{ activeUsersCount: number; users?: { id: string; name?: string; email?: string }[] }> {
    return apiClient.get(API_ENDPOINTS.ROLES.AFFECTED_USERS(roleId));
  },

  // ---------------------------------------------------------------------------
  // Role Permission Matrix
  // ---------------------------------------------------------------------------
  async getRolePermissions(roleId: string, superAdmin = true): Promise<RolePermissionsResponse> {
    const url = superAdmin
      ? API_ENDPOINTS.ROLES.SUPER_ADMIN_PERMISSIONS(roleId)
      : API_ENDPOINTS.ROLES.PERMISSIONS(roleId);
    const raw = await apiClient.get<unknown>(url);
    return normalizeRolePermissionsResponse(raw);
  },

  async assignRolePermissions(
    roleId: string,
    payload: AssignRolePermissionsPayload,
    superAdmin = true,
  ): Promise<RolePermissionsResponse> {
    const url = superAdmin
      ? API_ENDPOINTS.ROLES.SUPER_ADMIN_PERMISSIONS(roleId)
      : API_ENDPOINTS.ROLES.PERMISSIONS(roleId);
    const raw = await apiClient.put<unknown, AssignRolePermissionsPayload>(url, payload);
    return normalizeRolePermissionsResponse(raw);
  },

  async getBranches(organizationId?: string | null): Promise<RoleBranchOption[]> {
    const params = organizationId ? { organizationId } : undefined;
    try {
      const raw = await apiClient.get<unknown>(API_ENDPOINTS.ROLES.META_BRANCHES, { params });
      return normalizeBranchesResponse(raw);
    } catch {
      const fallbackRaw = await apiClient.get<unknown>(API_ENDPOINTS.BRANCHES.LIST, { params });
      return normalizeBranchesResponse(fallbackRaw);
    }
  },

  // ---------------------------------------------------------------------------
  // Permission Catalog & Dynamic Modules
  // ---------------------------------------------------------------------------
  async listPermissions(filters: PermissionCatalogFilters = {}): Promise<PermissionCatalogItem[]> {
    const raw = await apiClient.get<unknown>(API_ENDPOINTS.PERMISSIONS.LIST, {
      params: cleanParams({
        moduleCode: filters.moduleCode,
        search: filters.search,
        action: filters.action,
        includeLegacy: filters.includeLegacy,
      }),
    });
    return normalizePermissionCatalogResponse(raw);
  },

  async getMatrixTemplate(): Promise<ModulePermissionGroup[]> {
    const raw = await apiClient.get<unknown>(API_ENDPOINTS.PERMISSIONS.MATRIX_TEMPLATE);
    if (Array.isArray(raw)) return normalizeModuleGroups(raw);
    if (raw && typeof raw === 'object') {
      const obj = raw as Record<string, unknown>;
      if (Array.isArray(obj.modules)) return normalizeModuleGroups(obj.modules);
      if (Array.isArray(obj.data)) return normalizeModuleGroups(obj.data);
    }
    return [];
  },

  async createModule(payload: CreateModulePayload): Promise<{ message?: string; moduleCode?: string }> {
    return apiClient.post(API_ENDPOINTS.PERMISSIONS.CREATE_MODULE, payload);
  },

  async updateModule(
    moduleCode: string,
    payload: UpdateModulePayload,
  ): Promise<{ message?: string }> {
    return apiClient.put(API_ENDPOINTS.PERMISSIONS.UPDATE_MODULE(moduleCode), payload);
  },

  async deleteModule(moduleCode: string): Promise<{ message?: string }> {
    return apiClient.delete(API_ENDPOINTS.PERMISSIONS.DELETE_MODULE(moduleCode));
  },

  // ---------------------------------------------------------------------------
  // Staff Permission Overrides
  // ---------------------------------------------------------------------------
  async getStaffOverrides(staffId: string): Promise<StaffOverridesResponse> {
    const raw = await apiClient.get<unknown>(API_ENDPOINTS.STAFF_OVERRIDES.LIST(staffId));
    const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const nestedStaff =
      obj.staff && typeof obj.staff === 'object'
        ? (obj.staff as StaffOverrideTargetInfo)
        : null;
    const linkedUser =
      obj.linkedUser && typeof obj.linkedUser === 'object'
        ? (obj.linkedUser as { id?: string; displayName?: string; email?: string | null })
        : null;
    const homeBranch =
      obj.homeBranch && typeof obj.homeBranch === 'object'
        ? (obj.homeBranch as { id?: string; name?: string | null })
        : null;

    const staff: StaffOverrideTargetInfo | null =
      nestedStaff ??
      (typeof obj.staffId === 'string'
        ? {
            id: obj.staffId,
            employeeCode: typeof obj.employeeCode === 'string' ? obj.employeeCode : null,
            fullName:
              typeof obj.fullName === 'string'
                ? obj.fullName
                : linkedUser?.displayName ?? null,
            email: linkedUser?.email ?? null,
            branchName: homeBranch?.name ?? null,
            branchId: homeBranch?.id ?? null,
            user: linkedUser ?? null,
            branch: homeBranch ? { id: homeBranch.id, name: homeBranch.name } : null,
          }
        : null);

    return {
      staff,
      overrides: Array.isArray(obj.overrides) ? (obj.overrides as StaffOverrideItem[]) : [],
    };
  },

  async createStaffOverride(
    staffId: string,
    payload: CreateStaffOverridePayload,
  ): Promise<StaffOverrideItem> {
    return apiClient.post<StaffOverrideItem, CreateStaffOverridePayload>(
      API_ENDPOINTS.STAFF_OVERRIDES.CREATE(staffId),
      payload,
    );
  },

  async deleteStaffOverride(staffId: string, overrideId: string): Promise<{ message?: string }> {
    return apiClient.delete(API_ENDPOINTS.STAFF_OVERRIDES.DELETE(staffId, overrideId));
  },

  async getEffectivePermissions(staffId: string): Promise<StaffEffectivePermissionsResponse> {
    const raw = await apiClient.get<unknown>(API_ENDPOINTS.STAFF_OVERRIDES.EFFECTIVE(staffId));
    const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    return {
      staff: (obj.staff as StaffOverrideTargetInfo) ?? null,
      effectivePermissions: Array.isArray(obj.effectivePermissions)
        ? (obj.effectivePermissions as EffectivePermissionItem[])
        : [],
      resolvedCount: typeof obj.resolvedCount === 'number' ? obj.resolvedCount : undefined,
    };
  },
};
