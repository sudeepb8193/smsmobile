import { useRouter } from 'expo-router';
import { SMSButton, SMSSkeletonListItem } from '@/components/ui';
import { FeaturePlaceholderScreen, RoutePermissionGate } from '@/features/auth';

export function StaffCalendarScreen() {
  const router = useRouter();
  return (
    <RoutePermissionGate
      title="Calendar"
      policy={{ requiredAnyPermissions: ['appointments.view', 'staff_schedule.view'] }}
    >
      <FeaturePlaceholderScreen
        title="Appointment Calendar"
        moduleTag="Module 19 • Calendar"
        description="Permission-protected staff & branch schedule placeholder."
      >
        <SMSSkeletonListItem style={{ marginBottom: 14 }} />
        <SMSButton title="New Appointment Route" variant="primary" onPress={() => router.push('/(staff)/appointments/new')} fullWidth />
      </FeaturePlaceholderScreen>
    </RoutePermissionGate>
  );
}
