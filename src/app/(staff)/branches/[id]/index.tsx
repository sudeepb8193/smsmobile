import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { RoutePermissionGate } from '@/features/auth';
import { BranchDetailsScreen } from '@/features/branches';

export default function BranchDetailsRoute() {
  return (
    <RoutePermissionGate
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
        ],
        requiredPermission: 'branches.view',
      }}
    >
      <BranchDetailsScreen />
    </RoutePermissionGate>
  );
}
