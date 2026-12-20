import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { RoutePermissionGate } from '@/features/auth';
import { StaffSelfScheduleScreen } from '@/features/staff-scheduling';

export default function StaffMyScheduleRoute() {
  return (
    <RoutePermissionGate
      title="My Schedule"
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
        ],
        requiredPermission: 'staff_schedule.view',
      }}
    >
      <StaffSelfScheduleScreen />
    </RoutePermissionGate>
  );
}
