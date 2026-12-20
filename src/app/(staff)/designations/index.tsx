import { RoutePermissionGate } from '@/features/auth';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { StaffDesignationDirectoryScreen } from '@/features/staff-designation';

export default function StaffDesignationsDirectoryRoute() {
  return (
    <RoutePermissionGate
      title="Staff Designations & Services"
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
          OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
        ],
        requiredAnyPermissions: [
          'staff.view',
          'staff_designation.view',
          'staff_skill_rating.view',
          'staff_service.view',
          'staff_service_branch.view',
          'staff_commission.view',
        ],
      }}
    >
      <StaffDesignationDirectoryScreen />
    </RoutePermissionGate>
  );
}
