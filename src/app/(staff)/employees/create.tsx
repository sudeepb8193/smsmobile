import { RoutePermissionGate } from '@/features/auth';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { StaffCreateScreen } from '@/features/staff/screens/StaffCreateScreen';

export default function EmployeesCreateRoute() {
  return (
    <RoutePermissionGate
      title="Add Employee"
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        ],
        requiredPermission: 'staff.create',
      }}
    >
      <StaffCreateScreen />
    </RoutePermissionGate>
  );
}
