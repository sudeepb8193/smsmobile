import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  AcceptInvitePayload,
  AssignUserRolePayload,
  AvailableRoleOption,
  BulkAssignRolePayload,
  BulkAssignRoleResponse,
  ChangeUserStatusPayload,
  EffectivePermissionUnionItem,
  InviteUserPayload,
  InviteUserResponse,
  RoleRemovalImpactResponse,
  UpdateUserPayload,
  UserListFilters,
  UserListResponse,
  UserRoleDetailsResponse,
  UserSummary,
  VerifyInviteResponse,
} from '../types';

function cleanQueryParams(filters: UserListFilters = {}): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.status && filters.status !== 'all') params.status = filters.status;
  if (filters.roleId) params.roleId = filters.roleId;
  if (filters.branchId) params.branchId = filters.branchId;
  if (filters.organizationId) params.organizationId = filters.organizationId;
  if (filters.page) params.page = filters.page;
  if (filters.limit) params.limit = filters.limit;
  if (filters.sortBy) params.sortBy = filters.sortBy;
  if (filters.sortOrder) params.sortOrder = filters.sortOrder;
  return params;
}

function normalizeUserListResponse(raw: unknown): UserListResponse {
  if (Array.isArray(raw)) {
    return {
      items: raw as UserSummary[],
      total: raw.length,
      totalPages: 1,
    };
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const items =
      (Array.isArray(obj.items) ? obj.items : null) ??
      (Array.isArray(obj.data) ? obj.data : null) ??
      [];
    const pagination =
      (obj.pagination as UserListResponse['pagination']) ??
      (obj.meta as UserListResponse['meta']);
    return {
      items: items as UserSummary[],
      pagination,
      meta: pagination,
      total:
        pagination?.totalRecords ??
        pagination?.total ??
        (typeof obj.total === 'number' ? obj.total : (items as UserSummary[]).length),
      totalPages:
        pagination?.totalPages ??
        (typeof obj.totalPages === 'number' ? obj.totalPages : 1),
    };
  }
  return { items: [], total: 0, totalPages: 1 };
}

function normalizeRolesList(raw: unknown): AvailableRoleOption[] {
  if (Array.isArray(raw)) return raw as AvailableRoleOption[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as AvailableRoleOption[];
    if (Array.isArray(obj.roles)) return obj.roles as AvailableRoleOption[];
  }
  return [];
}

export const userApi = {
  async getUsers(filters: UserListFilters = {}): Promise<UserListResponse> {
    const raw = await apiClient.get<unknown>(API_ENDPOINTS.USERS.LIST, {
      params: cleanQueryParams(filters),
    });
    return normalizeUserListResponse(raw);
  },

  async getUserById(userId: string): Promise<UserSummary> {
    return apiClient.get<UserSummary>(API_ENDPOINTS.USERS.BY_ID(userId));
  },

  async inviteUser(payload: InviteUserPayload): Promise<InviteUserResponse> {
    return apiClient.post<InviteUserResponse, InviteUserPayload>(
      API_ENDPOINTS.USERS.INVITE,
      payload,
    );
  },

  async resendInvite(userId: string): Promise<InviteUserResponse> {
    return apiClient.post<InviteUserResponse>(API_ENDPOINTS.USERS.RESEND_INVITE(userId));
  },

  async verifyInviteToken(token: string): Promise<VerifyInviteResponse> {
    return apiClient.get<VerifyInviteResponse>(API_ENDPOINTS.USERS.VERIFY_INVITE, {
      params: { token },
    });
  },

  async acceptInvite(payload: AcceptInvitePayload): Promise<{ message?: string }> {
    return apiClient.post<{ message?: string }, AcceptInvitePayload>(
      API_ENDPOINTS.USERS.ACCEPT_INVITE,
      payload,
    );
  },

  async updateUser(userId: string, payload: UpdateUserPayload): Promise<UserSummary> {
    return apiClient.patch<UserSummary, UpdateUserPayload>(
      API_ENDPOINTS.USERS.UPDATE(userId),
      payload,
    );
  },

  async deleteUser(userId: string): Promise<{ message?: string }> {
    return apiClient.delete<{ message?: string }>(API_ENDPOINTS.USERS.DELETE(userId));
  },

  async changeUserStatus(
    userId: string,
    payload: ChangeUserStatusPayload,
  ): Promise<{ message?: string; status?: string }> {
    return apiClient.patch<{ message?: string; status?: string }, ChangeUserStatusPayload>(
      API_ENDPOINTS.USERS.STATUS(userId),
      payload,
    );
  },

  async getAvailableRoles(organizationId?: string | null): Promise<AvailableRoleOption[]> {
    const raw = await apiClient.get<unknown>(API_ENDPOINTS.USERS.AVAILABLE_ROLES, {
      params: organizationId ? { organizationId } : undefined,
    });
    return normalizeRolesList(raw);
  },

  async getUserRoleDetails(userId: string): Promise<UserRoleDetailsResponse> {
    const raw = await apiClient.get<unknown>(API_ENDPOINTS.USERS.ROLES(userId));
    const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    return {
      activeRoles: Array.isArray(obj.activeRoles)
        ? (obj.activeRoles as UserRoleDetailsResponse['activeRoles'])
        : [],
      historicalRoles: Array.isArray(obj.historicalRoles)
        ? (obj.historicalRoles as UserRoleDetailsResponse['historicalRoles'])
        : [],
      effectivePermissions: Array.isArray(obj.effectivePermissions)
        ? (obj.effectivePermissions as EffectivePermissionUnionItem[])
        : [],
    };
  },

  async assignRole(
    userId: string,
    payload: AssignUserRolePayload,
  ): Promise<{ message?: string }> {
    return apiClient.post<{ message?: string }, AssignUserRolePayload>(
      API_ENDPOINTS.USERS.ROLES(userId),
      payload,
    );
  },

  async setPrimaryRole(userId: string, roleId: string): Promise<{ message?: string }> {
    return apiClient.patch<{ message?: string }, Record<string, never>>(
      API_ENDPOINTS.USERS.SET_PRIMARY_ROLE(userId, roleId),
      {},
    );
  },

  async getRoleRemovalImpact(
    userId: string,
    roleId: string,
  ): Promise<RoleRemovalImpactResponse> {
    return apiClient.get<RoleRemovalImpactResponse>(
      API_ENDPOINTS.USERS.ROLE_REMOVAL_IMPACT(userId, roleId),
    );
  },

  async removeRole(userId: string, roleId: string): Promise<{ message?: string }> {
    return apiClient.delete<{ message?: string }>(
      API_ENDPOINTS.USERS.REMOVE_ROLE(userId, roleId),
    );
  },

  async bulkAssignRoles(payload: BulkAssignRolePayload): Promise<BulkAssignRoleResponse> {
    return apiClient.post<BulkAssignRoleResponse, BulkAssignRolePayload>(
      API_ENDPOINTS.USERS.BULK_ASSIGN_ROLE,
      payload,
    );
  },

  async getEffectivePermissions(userId: string): Promise<EffectivePermissionUnionItem[]> {
    const raw = await apiClient.get<unknown>(
      API_ENDPOINTS.USERS.EFFECTIVE_PERMISSIONS(userId),
    );
    if (Array.isArray(raw)) return raw as EffectivePermissionUnionItem[];
    if (raw && typeof raw === 'object') {
      const obj = raw as Record<string, unknown>;
      if (Array.isArray(obj.effectivePermissions)) {
        return obj.effectivePermissions as EffectivePermissionUnionItem[];
      }
      if (Array.isArray(obj.data)) {
        return obj.data as EffectivePermissionUnionItem[];
      }
    }
    return [];
  },
};
