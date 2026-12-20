import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { RoutePermissionGate } from '@/features/auth';
import { BranchCreateScreen } from '@/features/branches';

export default function CreateBranchRoute() {
  return (
    <RoutePermissionGate
      policy={{
        allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER],
        requiredPermission: 'branches.create',
      }}
    >
      <BranchCreateScreen />
    </RoutePermissionGate>
  );
}
