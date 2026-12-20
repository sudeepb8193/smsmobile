import type { AuthenticatedUser, OfficialRoleSlug } from '@/types';

export const OFFICIAL_ROLE_SLUGS = {
  SUPER_ADMIN: 'super-admin',
  OWNER: 'owner',
  BRANCH_MANAGER: 'branch-manager',
  FRONT_DESK: 'front-desk',
  SERVICE_STAFF: 'service-staff',
  INVENTORY_MANAGER: 'inventory-manager',
  ACCOUNTANT: 'accountant',
  MARKETING_MANAGER: 'marketing-manager',
  CUSTOMER: 'customer',
} as const satisfies Record<string, OfficialRoleSlug>;

export const STAFF_PORTAL_ROLES: ReadonlySet<OfficialRoleSlug> = new Set<OfficialRoleSlug>([
  'super-admin',
  'owner',
  'branch-manager',
  'front-desk',
  'service-staff',
  'inventory-manager',
  'accountant',
  'marketing-manager',
]);

export function normalizeRole(value?: string | null): string {
  if (!value || typeof value !== 'string') return '';
  return value.trim().toLowerCase().replace(/[\s_]+/g, '-');
}

export function getUserNormalizedRoles(user?: AuthenticatedUser | null): string[] {
  if (!user) return [];
  const raw = [
    user.roleSlug,
    user.role,
    ...(Array.isArray(user.roles) ? user.roles : []),
  ];
  const set = new Set<string>();
  for (const item of raw) {
    const normalized = normalizeRole(item);
    if (normalized) set.add(normalized);
  }
  return Array.from(set);
}

export function hasRole(
  user: AuthenticatedUser | null | undefined,
  allowedRoles: readonly string[],
): boolean {
  if (!user || allowedRoles.length === 0) return false;
  const userRoles = getUserNormalizedRoles(user);
  return allowedRoles.some((role) => userRoles.includes(normalizeRole(role)));
}

export function isSuperAdminUser(user?: AuthenticatedUser | null): boolean {
  return hasRole(user, [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN]);
}

export function isOwnerUser(user?: AuthenticatedUser | null): boolean {
  return hasRole(user, [OFFICIAL_ROLE_SLUGS.OWNER]);
}

export function isCustomerUser(user?: AuthenticatedUser | null): boolean {
  return hasRole(user, [OFFICIAL_ROLE_SLUGS.CUSTOMER]);
}

export function isStaffPortalUser(user?: AuthenticatedUser | null): boolean {
  const roles = getUserNormalizedRoles(user);
  return roles.some((r) => STAFF_PORTAL_ROLES.has(r as OfficialRoleSlug));
}

export function normalizePermissionKey(key?: string | null): string {
  if (!key || typeof key !== 'string') return '';
  return key.trim().toLowerCase();
}

export function getPermissionAliases(key: string): string[] {
  const normalized = normalizePermissionKey(key);
  if (!normalized) return [];

  const parts = normalized.split('.');
  if (parts.length !== 2) return [normalized];

  const moduleName = parts[0]!;
  const action = parts[1]!;
  const aliases = new Set<string>([normalized]);

  const spellingVariants = [moduleName];
  if (moduleName.includes('organisation')) {
    spellingVariants.push(moduleName.replace(/organisation/g, 'organization'));
  } else if (moduleName.includes('organization')) {
    spellingVariants.push(moduleName.replace(/organization/g, 'organisation'));
  }

  if (moduleName.includes('_')) spellingVariants.push(moduleName.replace(/_/g, '-'));
  if (moduleName.includes('-')) spellingVariants.push(moduleName.replace(/-/g, '_'));

  const actionVariants = [action];
  if (action === 'update') actionVariants.push('edit');
  if (action === 'edit') actionVariants.push('update');

  if (normalized.startsWith('staff')) {
    if (action === 'manage') {
      aliases.add(`${moduleName}.manage_status`);
      aliases.add(`${moduleName}.terminate`);
      aliases.add(`${moduleName}.link_user`);
      aliases.add(`${moduleName}.reveal_sensitive`);
      aliases.add(`${moduleName}.manage_versions`);
      aliases.add(`${moduleName}.transfer`);
    }
    if (
      [
        'manage_status',
        'terminate',
        'link_user',
        'reveal_sensitive',
        'manage_versions',
        'transfer',
      ].includes(action)
    ) {
      aliases.add(`${moduleName}.manage`);
    }
    if (action === 'upload' || action === 'assign') aliases.add(`${moduleName}.create`);
    if (action === 'download') aliases.add(`${moduleName}.view`);
    if (action === 'remove') {
      aliases.add(`${moduleName}.delete`);
      aliases.add(`${moduleName}.manage`);
    }
  }

  for (const mod of spellingVariants) {
    for (const act of actionVariants) {
      aliases.add(`${mod}.${act}`);
      if (mod.endsWith('es')) {
        aliases.add(`${mod.slice(0, -2)}.${act}`);
      } else if (mod.endsWith('s')) {
        aliases.add(`${mod.slice(0, -1)}.${act}`);
      } else {
        aliases.add(`${mod}s.${act}`);
        aliases.add(`${mod}es.${act}`);
      }
    }
  }

  return Array.from(aliases);
}

export function hasPermission(
  user: AuthenticatedUser | null | undefined,
  permissionKey: string,
  branchId: string | null = null,
): boolean {
  if (!user) return false;
  if (isSuperAdminUser(user) || isOwnerUser(user)) return true;

  const permissionsList = Array.isArray(user.permissions) ? user.permissions : [];
  if (permissionsList.includes('*')) return true;

  const targetAliases = getPermissionAliases(permissionKey);
  const matchedKey = targetAliases.find((alias) =>
    permissionsList.some((p) => normalizePermissionKey(p) === alias),
  );
  if (!matchedKey) return false;

  if (branchId && Array.isArray(user.effectivePermissions)) {
    const permEntry = user.effectivePermissions.find((ep) =>
      targetAliases.includes(normalizePermissionKey(ep.permissionKey)),
    );
    if (permEntry) {
      if (permEntry.isAllBranches || permEntry.scope === 'all_branches') return true;
      if (Array.isArray(permEntry.allowedBranchIds) && permEntry.allowedBranchIds.length > 0) {
        return permEntry.allowedBranchIds.includes(branchId);
      }
      return false;
    }
  }

  return true;
}

export function hasAnyPermission(
  user: AuthenticatedUser | null | undefined,
  permissionKeys: readonly string[] = [],
  branchId: string | null = null,
): boolean {
  if (permissionKeys.length === 0) return true;
  return permissionKeys.some((key) => hasPermission(user, key, branchId));
}

export function hasAllPermissions(
  user: AuthenticatedUser | null | undefined,
  permissionKeys: readonly string[] = [],
  branchId: string | null = null,
): boolean {
  if (permissionKeys.length === 0) return true;
  return permissionKeys.every((key) => hasPermission(user, key, branchId));
}

export interface RouteAccessPolicy {
  allowedRoles?: readonly string[];
  requiredPermission?: string;
  requiredPermissions?: readonly string[];
  requiredAnyPermissions?: readonly string[];
}

export function canAccessRoute(
  user: AuthenticatedUser | null | undefined,
  policy: RouteAccessPolicy,
  branchId: string | null = null,
): boolean {
  if (!user) return false;
  if (isSuperAdminUser(user)) return true;

  if (policy.requiredPermission && !hasPermission(user, policy.requiredPermission, branchId)) {
    return false;
  }
  if (
    policy.requiredPermissions &&
    policy.requiredPermissions.length > 0 &&
    !hasAllPermissions(user, policy.requiredPermissions, branchId)
  ) {
    return false;
  }
  if (
    policy.requiredAnyPermissions &&
    policy.requiredAnyPermissions.length > 0 &&
    !hasAnyPermission(user, policy.requiredAnyPermissions, branchId)
  ) {
    return false;
  }
  if (policy.allowedRoles && policy.allowedRoles.length > 0) {
    if (!hasRole(user, policy.allowedRoles)) return false;
  }
  return true;
}
