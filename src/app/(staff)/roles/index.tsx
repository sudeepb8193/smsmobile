import { RoutePermissionGate } from '@/features/auth';
import { RoleManagementScreen } from '@/features/role-permission';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';

export default function SuperAdminRolesIndexRoute() {
  return (
    <RoutePermissionGate
      policy={{
        allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
      }}
    >
      <RoleManagementScreen />
    </RoutePermissionGate>
  );
}
