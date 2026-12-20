import { useLocalSearchParams } from 'expo-router';
import { RoutePermissionGate } from '@/features/auth';
import { UserDetailsScreen } from '@/features/user';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';

export default function UserDetailsRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const resolvedId = Array.isArray(id) ? id[0] ?? '' : id ?? '';

  return (
    <RoutePermissionGate
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        ],
        requiredPermission: 'users.view',
      }}
    >
      <UserDetailsScreen userId={resolvedId} />
    </RoutePermissionGate>
  );
}
