import { useLocalSearchParams, useRouter } from 'expo-router';
import { SMSButton } from '@/components/ui';
import { FeaturePlaceholderScreen, RoutePermissionGate } from '@/features/auth';

export function StaffCustomersScreen() {
  const router = useRouter();
  return (
    <RoutePermissionGate title="Customers" policy={{ requiredPermission: 'customers.view' }}>
      <FeaturePlaceholderScreen
        title="Customers"
        moduleTag="Modules 15–16 • CRM"
        description="Permission-protected salon customer directory placeholder."
      >
        <SMSButton
          title="Sample Customer Detail Route"
          variant="outline"
          onPress={() => router.push({ pathname: '/(staff)/customers/[id]', params: { id: 'preview' } })}
          fullWidth
        />
      </FeaturePlaceholderScreen>
    </RoutePermissionGate>
  );
}

export function StaffCustomerDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  return (
    <RoutePermissionGate
      title="Customer Profile"
      onBackPress={() => router.back()}
      policy={{ requiredPermission: 'customers.view' }}
    >
      <FeaturePlaceholderScreen
        title="Customer Profile"
        subtitle={`Customer ID: ${params.id ?? 'none'}`}
        moduleTag="Modules 15–16 • CRM"
        onBackPress={() => router.back()}
        description="Dynamic customer profile route placeholder."
      />
    </RoutePermissionGate>
  );
}
