import { RoutePermissionGate } from '@/features/auth';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { StaffMyServicesScreen } from '@/features/staff-designation';

export default function StaffMyServicesRoute() {
  return (
    <RoutePermissionGate
      title="My Services & Specialties"
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
        ],
        requiredAnyPermissions: ['staff.view', 'staff_service.view'],
      }}
    >
      <StaffMyServicesScreen />
    </RoutePermissionGate>
  );
}
