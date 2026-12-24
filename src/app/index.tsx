import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { useAuth } from '@/hooks';
import { BrandedSplash, resolveAuthenticatedHomeHref } from '@/features/auth';

const BRANDED_SPLASH_MIN_MS = 900;

export default function IndexEntry() {
  const { isLoading, isAuthenticated, isStaffUser, isCustomerUser, requiresOnboarding } = useAuth();
  const [minDelayDone, setMinDelayDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinDelayDone(true);
    }, BRANDED_SPLASH_MIN_MS);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading || !minDelayDone) {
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
