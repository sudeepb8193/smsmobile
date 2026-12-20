import { useRouter } from 'expo-router';
import { SMSButton } from '@/components/ui';
import { FeaturePlaceholderScreen, RoutePermissionGate } from '@/features/auth';

export function StaffLeaveListScreen() {
  const router = useRouter();
  return (
    <RoutePermissionGate
      title="Leave Requests"
      onBackPress={() => router.back()}
      policy={{ requiredPermission: 'staff_leave.view' }}
    >
      <FeaturePlaceholderScreen
        title="Leave Requests"
        moduleTag="Module 09 • Leave"
        onBackPress={() => router.back()}
        description="Permission-protected staff leave overview placeholder."
      >
        <SMSButton title="Apply for Leave" variant="primary" onPress={() => router.push('/(staff)/leave/apply')} fullWidth />
      </FeaturePlaceholderScreen>
    </RoutePermissionGate>
  );
}

export function StaffLeaveApplyScreen() {
  const router = useRouter();
  return (
    <RoutePermissionGate
      title="Apply Leave"
      onBackPress={() => router.back()}
      policy={{ requiredPermission: 'staff_leave.create' }}
    >
      <FeaturePlaceholderScreen
        title="Apply for Leave"
        moduleTag="Module 09 • Leave"
        onBackPress={() => router.back()}
        description="Permission-protected leave application placeholder."
      />
    </RoutePermissionGate>
  );
}
