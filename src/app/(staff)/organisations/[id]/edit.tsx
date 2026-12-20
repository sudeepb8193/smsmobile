import { RoutePermissionGate } from '@/features/auth';
import { EditOrganisationScreen } from '@/features/super-admin-organisations';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';

export default function SuperAdminEditOrganisationRoute() {
  return (
    <RoutePermissionGate
      policy={{
        allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
        requiredPermission: 'organizations.edit',
      }}
    >
      <EditOrganisationScreen />
    </RoutePermissionGate>
  );
}
