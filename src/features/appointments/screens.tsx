import { useLocalSearchParams, useRouter } from 'expo-router';
import { FeaturePlaceholderScreen, RoutePermissionGate } from '@/features/auth';

export function StaffNewAppointmentScreen() {
  const router = useRouter();
  return (
    <RoutePermissionGate
      title="New Appointment"
      onBackPress={() => router.back()}
      policy={{ requiredPermission: 'appointments.create' }}
    >
      <FeaturePlaceholderScreen
        title="New Appointment"
        moduleTag="Module 18 • Appointments"
        onBackPress={() => router.back()}
        description="Permission-protected appointment creation route placeholder."
      />
    </RoutePermissionGate>
  );
}

export function StaffAppointmentDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  return (
    <RoutePermissionGate
      title="Appointment Detail"
      onBackPress={() => router.back()}
      policy={{ requiredPermission: 'appointments.view' }}
    >
      <FeaturePlaceholderScreen
        title="Appointment Detail"
        subtitle={`Appointment ID: ${params.id ?? 'none'}`}
        moduleTag="Module 18 • Appointments"
        onBackPress={() => router.back()}
        description="Dynamic appointment details route placeholder."
      />
    </RoutePermissionGate>
  );
}
