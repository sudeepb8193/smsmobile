import { useLocalSearchParams, useRouter } from 'expo-router';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { useBranch } from '@/hooks';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import { RoutePermissionGate } from '@/features/auth';
import { useServiceDetailsQuery } from '../hooks/useServices';
import { ServiceFormContent } from './ServiceFormScreen';

export function ServiceEditScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const serviceId = Array.isArray(id) ? id[0] : id;
  const { effectiveOrgId } = useBranch();

  const serviceQuery = useServiceDetailsQuery(serviceId, effectiveOrgId);

  return (
    <RoutePermissionGate
      title="Edit Service"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
        ],
        requiredPermission: 'services.edit',
      }}
    >
      {serviceQuery.isLoading ? (
        <SMSScreen
          header={
            <AppHeader title="Edit Service" onBackPress={() => router.back()} />
          }
        >
          <SMSLoading label="Loading service details..." />
        </SMSScreen>
      ) : serviceQuery.isError || !serviceQuery.data ? (
        <SMSScreen
          header={
            <AppHeader title="Edit Service" onBackPress={() => router.back()} />
          }
        >
          <SMSErrorState
            title="Service Not Found"
            message="The requested service could not be retrieved for editing."
            retryLabel="Retry"
            onRetry={() => void serviceQuery.refetch()}
          />
        </SMSScreen>
      ) : (
        <ServiceFormContent
          key={serviceQuery.data.id}
          mode="edit"
          initialService={serviceQuery.data}
        />
      )}
    </RoutePermissionGate>
  );
}
