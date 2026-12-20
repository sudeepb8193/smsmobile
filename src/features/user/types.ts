export type UserStatusValue = 'active' | 'pending_invite' | 'suspended' | 'deactivated';

export interface UserRoleRef {
  id: string;
  roleId?: string;
  assignmentId?: string;
  name: string;
  slug?: string;
  description?: string | null;
  roleType?: 'system' | 'custom' | string;
  status?: string;
  isPrimary?: boolean;
  isRoleInactive?: boolean;
  assignedAt?: string | null;
  removedAt?: string | null;
  assignedBy?: string | null;
  role?: {
    id: string;
    name: string;
    slug?: string;
    status?: string;
  } | null;
}

export interface UserBranchRef {
  id: string;
  name: string;
  code?: string | null;
}

export interface UserSummary {
  id: string;
  displayName: string;
  username?: string | null;
  email?: string | null;
  phoneCountryCode?: string | null;
  phoneNumber?: string | null;
  status: UserStatusValue;
  profilePhotoUrl?: string | null;
  isInviteExpired?: boolean;
  inviteExpiresAt?: string | null;
  inviteAcceptedAt?: string | null;
  lastLoginAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  primaryRole?: {
    id: string;
    name: string;
    slug?: string;
  } | null;
  activeRoles?: UserRoleRef[];
  homeBranch?: UserBranchRef | null;
  assignedBranches?: UserBranchRef[];
  organization?: {
    id: string;
    name: string;
  } | null;
}

export interface UserPaginationMeta {
  totalRecords?: number;
  total?: number;
  totalPages?: number;
  currentPage?: number;
  page?: number;
  pageSize?: number;
  limit?: number;
  hasNextPage?: boolean;
}

export interface UserListResponse {
  items: UserSummary[];
  pagination?: UserPaginationMeta;
  meta?: UserPaginationMeta;
  total?: number;
  totalPages?: number;
}

export interface UserListFilters {
  search?: string;
  status?: 'all' | UserStatusValue;
  roleId?: string;
  branchId?: string;
  organizationId?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface AvailableRoleOption {
  id: string;
  name: string;
  slug?: string;
  description?: string | null;
  roleType?: string;
  status: string;
}

export interface EffectivePermissionGrantRole {
  roleId: string;
  roleName: string;
  isPrimary?: boolean;
}

export interface EffectivePermissionUnionItem {
  id?: string;
  permissionKey: string;
  label?: string;
  action: string;
  moduleCode?: string;
  moduleLabel?: string;
  description?: string | null;
  grantedByRoles?: EffectivePermissionGrantRole[];
}

export interface UserRoleDetailsResponse {
  activeRoles: UserRoleRef[];
  historicalRoles: UserRoleRef[];
  effectivePermissions: EffectivePermissionUnionItem[];
}

export interface RoleRemovalImpactResponse {
  isLastRole: boolean;
  lostPermissionsCount: number;
  lostPermissions: {
    id?: string;
    permissionKey: string;
    label?: string;
    moduleCode?: string;
    moduleLabel?: string;
  }[];
}

export interface InviteUserPayload {
  displayName: string;
  email?: string;
  phoneCountryCode?: string;
  phoneNumber?: string;
  roleId: string;
  branchId?: string;
  organizationId?: string;
}

export interface InviteUserResponse {
  id: string;
  displayName: string;
  email?: string | null;
  inviteToken?: string;
  inviteExpiresAt?: string;
  status?: UserStatusValue;
}

export interface UpdateUserPayload {
  displayName?: string;
  email?: string;
  phoneCountryCode?: string;
  phoneNumber?: string;
  profilePhotoUrl?: string;
}

export interface ChangeUserStatusPayload {
  status: 'active' | 'suspended' | 'deactivated';
  reason?: string;
}

export interface AssignUserRolePayload {
  roleId: string;
  isPrimary?: boolean;
}

export interface BulkAssignRolePayload {
  userIds: string[];
  roleId: string;
  isPrimary?: boolean;
}

export interface BulkAssignRoleResponse {
  roleName?: string;
  assignedCount: number;
  totalRequested: number;
  skippedCount: number;
}

export interface VerifyInviteResponse {
  valid: boolean;
  expired?: boolean;
  message?: string;
  user?: {
    id?: string;
    displayName: string;
    email?: string | null;
    phoneNumber?: string | null;
    organization?: {
      id?: string;
      name: string;
    } | null;
  } | null;
}

export interface AcceptInvitePayload {
  token: string;
  password: string;
}
