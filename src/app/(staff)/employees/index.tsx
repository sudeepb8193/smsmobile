import { RoutePermissionGate } from '@/features/auth';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { StaffDirectoryScreen } from '@/features/staff/screens/StaffDirectoryScreen';

export default function EmployeesDirectoryRoute() {
  return (
    <RoutePermissionGate
      title="Staff Management"
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
          OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
        ],
        requiredPermission: 'staff.view',
      }}
    >
      <StaffDirectoryScreen />
    </RoutePermissionGate>
  );
}
