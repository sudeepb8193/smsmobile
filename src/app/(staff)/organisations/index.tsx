import { RoutePermissionGate } from '@/features/auth';
import { OrganisationListScreen } from '@/features/super-admin-organisations';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';

export default function SuperAdminOrganisationsRoute() {
  return (
    <RoutePermissionGate
      policy={{
        allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
        requiredPermission: 'organizations.view',
      }}
    >
      <OrganisationListScreen />
    </RoutePermissionGate>
  );
}
