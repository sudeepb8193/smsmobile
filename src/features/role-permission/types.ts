export type RoleType = 'system' | 'custom';
export type RoleStatus = 'active' | 'inactive';
export type BranchScope = 'all_branches' | 'own_branch' | 'restricted_branches';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'update'
  | 'delete'
  | 'manage'
  | 'approve'
  | 'reject'
  | 'export'
  | 'print';

export interface RoleSummary {
  id: string;
  name: string;
  slug?: string;
  description?: string | null;
  roleType?: RoleType;
  isSystem?: boolean;
  status: RoleStatus;
  organizationId?: string | null;
  organizationName?: string | null;
  activeUsersCount?: number;
  permissionsCount?: number;
  updatedAt?: string;
  createdAt?: string;
}

export interface RolePaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface RoleListResponse {
  roles: RoleSummary[];
  pagination?: RolePaginationMeta;
}

export interface RoleListFilterParams {
  search?: string;
  roleType?: 'all' | RoleType;
  status?: 'all' | RoleStatus;
  organizationId?: string;
  page?: number;
  limit?: number;
}

export interface CreateRolePayload {
  name: string;
  description?: string;
  cloneFromRoleId?: string;
  organizationId?: string;
}

export interface UpdateRolePayload {
  name?: string;
  description?: string;
  status?: RoleStatus;
}

export interface ModulePermissionItem {
  id?: string;
  key: string;
  permissionKey?: string;
  label: string;
  action: PermissionAction | string;
  description?: string | null;
  granted?: boolean;
  branchScope?: BranchScope;
  branchIds?: string[];
  isLegacy?: boolean;
}

export interface ModulePermissionGroup {
  moduleCode: string;
  moduleLabel: string;
  description?: string | null;
  permissions: ModulePermissionItem[];
}

export interface BackendRolePermissionAssignment {
  id?: string;
  permissionId?: string;
  permissionKey: string;
  moduleCode: string;
  moduleLabel?: string;
  action?: string;
  label?: string;
  description?: string | null;
  scope: BranchScope;
  restrictedBranches?: {
    branchId: string;
    branchName?: string;
    branchCode?: string;
  }[];
}

export interface RolePermissionsResponse {
  role: RoleSummary;
  modules: ModulePermissionGroup[];
  assignments?: BackendRolePermissionAssignment[];
  versionToken?: string | null;
  updatedAt?: string | null;
}

export interface PermissionAssignmentInput {
  permissionKey: string;
  scope: BranchScope;
  restrictedBranchIds?: string[];
}

export interface AssignRolePermissionsPayload {
  permissions: PermissionAssignmentInput[];
  expectedUpdatedAt?: string | null;
}

export interface MatrixPermissionAssignmentState {
  granted: boolean;
  branchScope: BranchScope;
  branchIds: string[];
}

export type RoleAssignmentMap = Record<string, MatrixPermissionAssignmentState>;

export interface RoleBranchOption {
  id: string;
  name: string;
  code?: string | null;
  status?: string;
  organizationId?: string | null;
}

export interface PermissionCatalogItem {
  id?: string;
  permissionKey: string;
  label: string;
  action: PermissionAction | string;
  moduleCode: string;
  moduleLabel?: string;
  description?: string | null;
  isLegacy?: boolean;
}

export interface PermissionCatalogFilters {
  moduleCode?: string;
  search?: string;
  action?: string;
  includeLegacy?: boolean;
}

export interface CreateModulePayload {
  moduleCode: string;
  moduleLabel: string;
  actions: ('create' | 'view' | 'edit' | 'delete' | 'approve' | 'export' | 'print')[];
  description?: string;
}

export interface UpdateModulePayload {
  moduleLabel: string;
  actions?: ('create' | 'view' | 'edit' | 'delete' | 'approve' | 'export' | 'print')[];
  description?: string;
}

export type StaffOverrideType = 'grant' | 'revoke';

export interface StaffOverrideTargetInfo {
  id: string;
  employeeCode?: string | null;
  fullName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  branchName?: string | null;
  branchId?: string | null;
  organizationId?: string | null;
  roleName?: string | null;
  user?: {
    id?: string;
    email?: string | null;
    firstName?: string | null;
    lastName?: string | null;
  } | null;
  branch?: {
    id?: string;
    name?: string | null;
  } | null;
}

export interface StaffOverrideItem {
  id: string;
  staffId: string;
  permissionKey: string;
  permissionLabel?: string | null;
  overrideType: StaffOverrideType;
  branchId?: string | null;
  branchName?: string | null;
  reason: string;
  expiresAt?: string | null;
  createdAt?: string;
  createdByName?: string | null;
}

export interface StaffOverridesResponse {
  staff: StaffOverrideTargetInfo | null;
  overrides: StaffOverrideItem[];
}

export interface CreateStaffOverridePayload {
  staffId: string;
  permissionKey: string;
  overrideType: StaffOverrideType;
  branchId?: string | null;
  reason: string;
  expiresAt?: string | null;
}

export interface EffectivePermissionItem {
  permissionKey: string;
  label?: string;
  moduleCode?: string;
  action?: string;
  branchScope?: BranchScope | string;
  branchIds?: string[];
  isStaffOverrideGrant?: boolean;
  source?: string;
}

export interface StaffEffectivePermissionsResponse {
  staff: StaffOverrideTargetInfo | null;
  effectivePermissions: EffectivePermissionItem[];
  resolvedCount?: number;
}

export type RolePermissionTabKey = 'roles' | 'permissions' | 'overrides';
