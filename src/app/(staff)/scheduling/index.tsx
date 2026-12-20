import { useLocalSearchParams } from 'expo-router';
import { usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { RoutePermissionGate } from '@/features/auth';
import {
  StaffSchedulingWorkspaceScreen,
  StaffSelfScheduleScreen,
} from '@/features/staff-scheduling';

export default function StaffSchedulingIndexRoute() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const { canAccessRoute } = usePermission();

  const isServiceStaffOnly =
    canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.SERVICE_STAFF] }) &&
    !canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      ],
    });

  return (
    <RoutePermissionGate
      title="Staff Scheduling"
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
          OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
        ],
        requiredPermission: 'staff_schedule.view',
      }}
    >
      {isServiceStaffOnly ? (
        <StaffSelfScheduleScreen />
      ) : (
        <StaffSchedulingWorkspaceScreen
          initialTab={tab ? String(tab) : undefined}
        />
      )}
    </RoutePermissionGate>
  );
}
