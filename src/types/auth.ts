export type UserStatus =
  | 'active'
  | 'pending_invite'
  | 'deactivated'
  | 'suspended'
  | 'inactive';

export type OfficialRoleSlug =
  | 'super-admin'
  | 'owner'
  | 'branch-manager'
  | 'front-desk'
  | 'service-staff'
  | 'inventory-manager'
  | 'accountant'
  | 'marketing-manager'
  | 'customer';

export type PermissionScope =
  | 'all_branches'
  | 'own_branch'
  | 'restricted_branches';

export interface EffectivePermissionEntry {
  permissionKey: string;
  moduleCode: string;
  action: string;
  label: string;
  scope: PermissionScope;
  allowedBranchIds: string[];
  isAllBranches: boolean;
  grantedByRoleNames?: string[];
  isStaffOverrideGrant?: boolean;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  logoUrl?: string | null;
  businessType?: string | null;
  slug?: string;
  code?: string | null;
  operatingMode?: string | null;
  marketplaceListingStatus?: string | null;
  status?: string;
  onboardingStep?: number;
}

export interface AuthenticatedUser {
  id: string;
  displayName: string;
  email: string;
  organizationId: string | null;
  organizationName: string | null;
  organizationLogo: string | null;
  businessType: string | null;
  organization: OrganizationSummary | null;
  status: UserStatus | string;
  lastLoginAt?: string | null;
  role: string;
  roleSlug: string;
  roles: string[];
  permissions: string[];
  effectivePermissions: EffectivePermissionEntry[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  phoneNumber?: string;
  phoneCountryCode?: string;
  organizationId?: string;
  organizationSlug?: string;
  organizationName?: string;
  marketingOptIn?: boolean;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface AuthSessionPayload {
  user: AuthenticatedUser;
  accessToken: string;
  refreshToken: string;
  requiresProfileLinkVerification?: boolean;
}
