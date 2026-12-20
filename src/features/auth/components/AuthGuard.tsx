import { useEffect, type ReactNode } from 'react';
import { BackHandler } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useAuth, usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS, type RouteAccessPolicy } from '@/lib/permissions';
import { SMSErrorState } from '@/components/feedback';
import { SMSHeader, SMSScreen } from '@/components/layout';
import { BrandedSplash } from './BrandedSplash';

export function resolveAuthenticatedHomeHref(params: {
  isStaffUser: boolean;
  isCustomerUser: boolean;
  requiresOnboarding: boolean;
}): '/(onboarding)/business' | '/(staff)/(tabs)/home' | '/(customer)/(tabs)/home' | '/unauthorized' {
  if (params.isCustomerUser) {
    return '/(customer)/(tabs)/home';
  }
  if (params.isStaffUser) {
    return params.requiresOnboarding ? '/(onboarding)/business' : '/(staff)/(tabs)/home';
  }
  return '/unauthorized';
}

export function PublicAuthGate({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, isStaffUser, isCustomerUser, requiresOnboarding } = useAuth();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!isAuthenticated) return true;
      return false;
    });
    return () => sub.remove();
  }, [isAuthenticated]);

  if (isLoading) {
    return <BrandedSplash statusText="Restoring your session..." />;
  }

  if (isAuthenticated) {
    return (
      <Redirect
        href={resolveAuthenticatedHomeHref({
          isStaffUser,
          isCustomerUser,
          requiresOnboarding,
        })}
      />
    );
  }

  return <>{children}</>;
}

export function StaffProtectedGate({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, isStaffUser } = useAuth();

  if (isLoading) {
    return <BrandedSplash statusText="Verifying staff access..." />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!isStaffUser) {
    return <Redirect href="/unauthorized" />;
  }

  return <>{children}</>;
}

export function CustomerProtectedGate({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, isCustomerUser } = useAuth();

  if (isLoading) {
    return <BrandedSplash statusText="Verifying customer session..." />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!isCustomerUser) {
    return <Redirect href="/unauthorized" />;
  }

  return <>{children}</>;
}

export function OnboardingProtectedGate({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, isStaffUser, requiresOnboarding } = useAuth();
  const { canAccessRoute } = usePermission();
  const params = useLocalSearchParams<{ mode?: string }>();

  if (isLoading) {
    return <BrandedSplash statusText="Checking salon setup..." />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  const isSuperAdmin = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN] });
  const isOwner = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER] });

  if (!isStaffUser || (!isOwner && !isSuperAdmin)) {
    return <Redirect href="/unauthorized" />;
  }

  // Completed owners cannot accidentally re-enter onboarding unless explicitly opening ?mode=edit.
  if (isOwner && !isSuperAdmin && !requiresOnboarding && params.mode !== 'edit') {
    return <Redirect href="/(staff)/(tabs)/home" />;
  }

  return <>{children}</>;
}

export interface RoutePermissionGateProps {
  policy: RouteAccessPolicy;
  title?: string;
  onBackPress?: () => void;
  children: ReactNode;
}

export function RoutePermissionGate({
  policy,
  title = 'Restricted Area',
  onBackPress,
  children,
}: RoutePermissionGateProps) {
  const { canAccessRoute } = usePermission();

  if (!canAccessRoute(policy)) {
    return (
      <SMSScreen header={<SMSHeader title={title} onBackPress={onBackPress} />}>
        <SMSErrorState
          title="Permission Required"
          errorCode="FORBIDDEN"
          message="Your current role or branch assignment does not grant access to this feature."
          retryLabel={onBackPress ? 'Go Back' : undefined}
          onRetry={onBackPress}
        />
      </SMSScreen>
    );
  }

  return <>{children}</>;
}
