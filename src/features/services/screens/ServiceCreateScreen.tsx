import { useRouter } from 'expo-router';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { RoutePermissionGate } from '@/features/auth';
import { ServiceFormContent } from './ServiceFormScreen';

export function ServiceCreateScreen() {
  const router = useRouter();

  return (
    <RoutePermissionGate
      title="Create Service"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
        ],
        requiredPermission: 'services.create',
      }}
    >
      <ServiceFormContent mode="create" />
    </RoutePermissionGate>
  );
}
