import type { ReactNode } from 'react';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSErrorState } from '@/components/feedback';
import { RoutePermissionGate } from '@/features/auth';
import { usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS, type RouteAccessPolicy } from '@/lib/permissions';

export const ADDON_ALLOWED_ROLES = [
  OFFICIAL_ROLE_SLUGS.OWNER,
  OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
  OFFICIAL_ROLE_SLUGS.FRONT_DESK,
  OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
  OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
] as const;

export interface ExcludeSuperAdminAddonGateProps {
  policy?: RouteAccessPolicy;
  title?: string;
  onBackPress?: () => void;
  children: ReactNode;
}

/**
 * Mirrors Web ExcludeSuperAdminAddonGuard + AddonRoutes RoleGuard:
 * 1. Platform SUPER_ADMIN is excluded from daily tenant salon add-on operations.
 * 2. Customer accounts cannot access internal add-on management screens.
 */
export function ExcludeSuperAdminAddonGate({
  policy = {
    allowedRoles: ADDON_ALLOWED_ROLES,
    requiredPermission: 'addons.view',
  },
  title = 'Add-on Management',
  onBackPress,
  children,
}: ExcludeSuperAdminAddonGateProps) {
  const { isSuperAdmin } = usePermission();

  if (isSuperAdmin) {
    return (
      <SMSScreen header={<AppHeader title={title} onBackPress={onBackPress} />}>
        <SMSErrorState
          title="Permission Required"
          errorCode="FORBIDDEN"
          message="Platform Super Admin accounts cannot access or operate tenant salon add-ons."
          retryLabel={onBackPress ? 'Go Back' : undefined}
          onRetry={onBackPress}
        />
      </SMSScreen>
    );
  }

  return (
    <RoutePermissionGate title={title} onBackPress={onBackPress} policy={policy}>
      {children}
    </RoutePermissionGate>
  );
}
