import { RoutePermissionGate } from '@/features/auth';
import { PermissionCatalogScreen } from '@/features/role-permission';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';

export default function SuperAdminPermissionCatalogRoute() {
  return (
    <RoutePermissionGate
      policy={{
        allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
      }}
    >
      <PermissionCatalogScreen />
    </RoutePermissionGate>
  );
}
