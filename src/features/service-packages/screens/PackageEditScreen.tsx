import { useLocalSearchParams, useRouter } from 'expo-router';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { normalizeApiError } from '@/lib/api/errors';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import { ExcludeSuperAdminPackageGate } from '../components/ExcludeSuperAdminPackageGate';
import { useServicePackageDetailQuery } from '../hooks/useServicePackages';
import { PackageEditForm } from '../components/PackageEditModal';

export function PackageEditScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const packageId = Array.isArray(id) ? id[0] : id;

  const {
    data: pkg,
    isLoading,
    isError,
    error,
    refetch,
  } = useServicePackageDetailQuery(packageId);

  return (
    <ExcludeSuperAdminPackageGate
      title="Edit Service Package"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER],
        requiredPermission: 'service_packages.edit',
      }}
    >
      <SMSScreen
        scrollable
        keyboardAware
        header={
          <AppHeader
            testID="package-edit-header"
            title="Edit Service Package"
            subtitle={pkg?.name ?? 'Update bundle details'}
            onBackPress={() => router.back()}
          />
        }
      >
        {isLoading ? (
          <SMSLoading label="Loading service package..." />
        ) : isError || !pkg ? (
          <SMSErrorState
            title="Package Not Found"
            message={
              normalizeApiError(error).message ||
              'Unable to load service package for editing.'
            }
            retryLabel="Retry"
            onRetry={() => void refetch()}
          />
        ) : (
          <PackageEditForm
            key={pkg.id}
            pkg={pkg}
            showActions
            onCancel={() => router.back()}
            onSuccess={() =>
              router.replace(`/(staff)/service-packages/${pkg.id}` as never)
            }
          />
        )}
      </SMSScreen>
    </ExcludeSuperAdminPackageGate>
  );
}
