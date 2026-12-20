import { useLocalSearchParams, useRouter } from 'expo-router';
import { FeaturePlaceholderScreen, RoutePermissionGate } from '@/features/auth';

export function StaffCheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ appointmentId?: string }>();

  return (
    <RoutePermissionGate
      title="POS Checkout"
      onBackPress={() => router.back()}
      policy={{ requiredAnyPermissions: ['pos.view', 'invoices.create', 'payments.create'] }}
    >
      <FeaturePlaceholderScreen
        title="POS & Billing"
        subtitle={`Appointment: ${params.appointmentId ?? 'none'}`}
        moduleTag="Modules 28–31 • POS"
        onBackPress={() => router.back()}
        description="Permission-protected POS checkout & invoice route placeholder. Integer minor-unit currency rules enforced."
      />
    </RoutePermissionGate>
  );
}
