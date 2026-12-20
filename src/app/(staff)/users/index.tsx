import { RoutePermissionGate } from '@/features/auth';
import { UserManagementScreen } from '@/features/user';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';

export default function UsersIndexRoute() {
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
      <UserManagementScreen />
    </RoutePermissionGate>
  );
}
