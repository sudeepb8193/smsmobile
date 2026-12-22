import { useRouter } from 'expo-router';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { AppHeader, SMSScreen } from '@/components/layout';
import { ExcludeSuperAdminPackageGate } from '../components/ExcludeSuperAdminPackageGate';
import { PackageCreateForm } from '../components/PackageCreateForm';

export function PackageCreateScreen() {
  const router = useRouter();

  return (
    <ExcludeSuperAdminPackageGate
      title="Create Service Package"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER],
        requiredPermission: 'service_packages.create',
      }}
    >
      <SMSScreen
        scrollable
        keyboardAware
        header={
          <AppHeader
            testID="package-create-header"
            title="Create Service Package"
            subtitle="Identity, services, pricing & branch rules"
            onBackPress={() => router.back()}
          />
        }
      >
        <PackageCreateForm
          onCancel={() => router.back()}
          onSuccess={(created) =>
            router.replace(`/(staff)/service-packages/${created.id}` as never)
          }
        />
      </SMSScreen>
    </ExcludeSuperAdminPackageGate>
  );
}
