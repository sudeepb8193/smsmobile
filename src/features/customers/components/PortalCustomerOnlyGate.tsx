import type { ReactNode } from 'react';
import { RoutePermissionGate } from '@/features/auth';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';

export interface PortalCustomerOnlyGateProps {
  title?: string;
  children: ReactNode;
  onBackPress?: () => void;
}

export function PortalCustomerOnlyGate({
  title = 'My Customer Profile',
  children,
  onBackPress,
}: PortalCustomerOnlyGateProps) {
  return (
    <RoutePermissionGate
      title={title}
      onBackPress={onBackPress}
      policy={{
        allowedRoles: [OFFICIAL_ROLE_SLUGS.CUSTOMER],
      }}
    >
      {children}
    </RoutePermissionGate>
  );
}
