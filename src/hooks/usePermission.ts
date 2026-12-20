import { useCallback } from 'react';
import {
  canAccessRoute,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  isSuperAdminUser,
  type RouteAccessPolicy,
} from '@/lib/permissions';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';

export function usePermission(branchIdOverride?: string | null) {
  const user = useAuthStore((s) => s.user);
  const selectedBranchId = useBranchStore((s) => s.selectedBranch?.id ?? null);
  const effectiveBranchId = branchIdOverride !== undefined ? branchIdOverride : selectedBranchId;

  const can = useCallback(
    (permissionKey: string) => hasPermission(user, permissionKey, effectiveBranchId),
    [user, effectiveBranchId],
  );

  const canAny = useCallback(
    (permissionKeys: readonly string[]) =>
      hasAnyPermission(user, permissionKeys, effectiveBranchId),
    [user, effectiveBranchId],
  );

  const canAll = useCallback(
    (permissionKeys: readonly string[]) =>
      hasAllPermissions(user, permissionKeys, effectiveBranchId),
    [user, effectiveBranchId],
  );

  const canAccess = useCallback(
    (policy: RouteAccessPolicy) => canAccessRoute(user, policy, effectiveBranchId),
    [user, effectiveBranchId],
  );

  return {
    can,
    canAny,
    canAll,
    canAccessRoute: canAccess,
    isSuperAdmin: isSuperAdminUser(user),
  };
}
