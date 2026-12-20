import { useLocalSearchParams } from 'expo-router';
import { RoutePermissionGate } from '@/features/auth';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { StaffDetailsScreen } from '@/features/staff/screens/StaffDetailsScreen';

export default function EmployeesDetailsRoute() {
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();

  return (
    <RoutePermissionGate
      title="Employee Profile"
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
        ],
        requiredPermission: 'staff.view',
      }}
    >
      <StaffDetailsScreen
        staffId={String(id ?? '')}
        initialTab={tab ? String(tab) : undefined}
      />
    </RoutePermissionGate>
  );
}
