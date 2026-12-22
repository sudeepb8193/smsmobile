import type { ReactNode } from 'react';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSErrorState } from '@/components/feedback';
import { RoutePermissionGate } from '@/features/auth';
import { usePermission } from '@/hooks';
import type { RouteAccessPolicy } from '@/lib/permissions';

export interface ExcludeSuperAdminPackageGateProps {
  policy: RouteAccessPolicy;
  title?: string;
  onBackPress?: () => void;
  children: ReactNode;
}

/**
 * Mirrors Web ExcludeSuperAdminPackageGuard + RouteGuard:
 * Service Packages belong exclusively to tenant salons.
 * Platform SUPER_ADMIN must never access tenant package catalogs, purchases, or portals.
 */
export function ExcludeSuperAdminPackageGate({
  policy,
  title = 'Service Packages',
  onBackPress,
  children,
}: ExcludeSuperAdminPackageGateProps) {
  const { isSuperAdmin } = usePermission();

  if (isSuperAdmin) {
    return (
      <SMSScreen header={<AppHeader title={title} onBackPress={onBackPress} />}>
        <SMSErrorState
          title="Permission Required"
          errorCode="FORBIDDEN"
          message="Service Packages belong exclusively to tenant salons. Super Admin does not manage salon package catalogs."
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
