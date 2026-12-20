import { RoutePermissionGate } from '@/features/auth';
import { StaffOverridesScreen } from '@/features/role-permission';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';

export default function SuperAdminStaffOverridesRoute() {
  return (
    <RoutePermissionGate
      policy={{
        allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
      }}
    >
      <StaffOverridesScreen />
    </RoutePermissionGate>
  );
}
