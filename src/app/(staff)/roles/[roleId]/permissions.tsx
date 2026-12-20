import { useLocalSearchParams } from 'expo-router';
import { RoutePermissionGate } from '@/features/auth';
import { RolePermissionsScreen } from '@/features/role-permission';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';

export default function SuperAdminRolePermissionsRoute() {
  const { roleId } = useLocalSearchParams<{ roleId?: string | string[] }>();
  const resolvedRoleId = Array.isArray(roleId) ? roleId[0] ?? '' : roleId ?? '';

  return (
    <RoutePermissionGate
      policy={{
        allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
      }}
    >
      <RolePermissionsScreen roleId={resolvedRoleId} />
    </RoutePermissionGate>
  );
}
