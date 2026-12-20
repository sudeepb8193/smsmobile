import { RoutePermissionGate } from '@/features/auth';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { StaffSelfProfileScreen } from '@/features/staff/screens/StaffSelfProfileScreen';

export default function EmployeesSelfProfileRoute() {
  return (
    <RoutePermissionGate
      title="My Staff Profile"
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
        ],
        requiredPermission: 'staff.view',
      }}
    >
      <StaffSelfProfileScreen />
    </RoutePermissionGate>
  );
}
