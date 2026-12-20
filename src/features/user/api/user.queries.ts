import { queryClient } from '@/lib/query/queryClient';
import { queryKeys } from '@/lib/query/queryKeys';
import { authApi } from '@/features/auth';
import { useAuthStore } from '@/store/authStore';
import { logger } from '@/lib/logger';

export async function invalidateUserQueries(
  organizationId?: string | null,
  userId?: string | null,
) {
  await queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
  if (userId) {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.users.detail(organizationId, userId),
    });
    await queryClient.invalidateQueries({
      queryKey: queryKeys.users.rolesDetail(organizationId, userId),
    });
  }
}

export async function syncCurrentUserSession() {
  try {
    const currentUser = useAuthStore.getState().user;
    if (!currentUser) return;
    const freshProfile = await authApi.getMe();
    useAuthStore.getState().setUser({
      ...currentUser,
      ...freshProfile,
    });
  } catch (err) {
    logger.debug('Skipped post-user-role profile refresh', { err });
  }
}
