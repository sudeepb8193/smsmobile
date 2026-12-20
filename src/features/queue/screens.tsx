import { useRouter } from 'expo-router';
import { SMSButton } from '@/components/ui';
import { FeaturePlaceholderScreen, RoutePermissionGate } from '@/features/auth';

export function StaffQueueScreen() {
  const router = useRouter();
  return (
    <RoutePermissionGate
      title="Walk-in Queue"
      policy={{ requiredAnyPermissions: ['appointments.view', 'pos.view'] }}
    >
      <FeaturePlaceholderScreen
        title="Service Queue"
        moduleTag="Module 20 • Queue"
        description="Permission-protected check-in queue and active service tracking placeholder."
      >
        <SMSButton
          title="Sample Checkout Route"
          variant="secondary"
          onPress={() => router.push({ pathname: '/(staff)/checkout/[appointmentId]', params: { appointmentId: 'preview' } })}
          fullWidth
        />
      </FeaturePlaceholderScreen>
    </RoutePermissionGate>
  );
}
