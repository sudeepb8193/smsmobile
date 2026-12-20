import { queryClient } from '@/lib/query/queryClient';
import { queryKeys } from '@/lib/query/queryKeys';
import { authApi } from '@/features/auth';
import { useAuthStore } from '@/store/authStore';
import { logger } from '@/lib/logger';

export async function invalidateRolePermissionQueries(roleId?: string | null) {
  await queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
  await queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all });
  if (roleId) {
    await queryClient.invalidateQueries({ queryKey: queryKeys.roles.permissions(roleId) });
  }
}

export async function invalidateStaffOverrideQueries(staffId?: string | null) {
  if (staffId) {
    await queryClient.invalidateQueries({ queryKey: queryKeys.staffOverrides.list(staffId) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.staffOverrides.effective(staffId) });
  } else {
    await queryClient.invalidateQueries({ queryKey: queryKeys.staffOverrides.all });
  }
}

/**
 * Silently refreshes authenticated user permissions without resetting auth status.
 */
export async function syncCurrentUserPermissions() {
  try {
    const currentUser = useAuthStore.getState().user;
    if (!currentUser) return;
    const freshProfile = await authApi.getMe();
    useAuthStore.getState().setUser({
      ...currentUser,
      ...freshProfile,
    });
  } catch (err) {
    logger.debug('Skipped post-permission profile refresh', { err });
  }
}
