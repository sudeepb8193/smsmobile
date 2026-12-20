import { RoutePermissionGate } from '@/features/auth';
import { OrganisationDetailsScreen } from '@/features/super-admin-organisations';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';

export default function SuperAdminOrganisationDetailsRoute() {
  return (
    <RoutePermissionGate
      policy={{
        allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
        requiredPermission: 'organizations.view',
      }}
    >
      <OrganisationDetailsScreen />
    </RoutePermissionGate>
  );
}
