import { RoutePermissionGate } from '@/features/auth';
import { CreateOrganisationScreen } from '@/features/super-admin-organisations';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';

export default function SuperAdminCreateOrganisationRoute() {
  return (
    <RoutePermissionGate
      policy={{
        allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
        requiredPermission: 'organizations.create',
      }}
    >
      <CreateOrganisationScreen />
    </RoutePermissionGate>
  );
}
