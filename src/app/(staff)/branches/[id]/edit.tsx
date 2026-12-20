import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { RoutePermissionGate } from '@/features/auth';
import { BranchEditScreen } from '@/features/branches';

export default function EditBranchRoute() {
  return (
    <RoutePermissionGate
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        ],
        requiredPermission: 'branches.edit',
      }}
    >
      <BranchEditScreen />
    </RoutePermissionGate>
  );
}
