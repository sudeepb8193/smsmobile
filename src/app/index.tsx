import { Redirect } from 'expo-router';
import { useAuth } from '@/hooks';
import { BrandedSplash, resolveAuthenticatedHomeHref } from '@/features/auth';

export default function IndexEntry() {
  const { isLoading, isAuthenticated, isStaffUser, isCustomerUser, requiresOnboarding } = useAuth();

  if (isLoading) {
    return <BrandedSplash statusText="Restoring your session..." />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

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
