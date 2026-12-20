import { useRouter } from 'expo-router';
import { FeaturePlaceholderScreen, RoutePermissionGate } from '@/features/auth';

export function StaffAttendanceScreen() {
  const router = useRouter();
  return (
    <RoutePermissionGate
      title="Attendance"
      onBackPress={() => router.back()}
      policy={{ requiredAnyPermissions: ['staff_attendance.view', 'staff-attendance.view'] }}
    >
      <FeaturePlaceholderScreen
        title="Staff Attendance"
        moduleTag="Module 08 • Attendance"
        onBackPress={() => router.back()}
        description="Geofenced check-in / check-out foundation wired to src/services/location.ts. Full UI arrives in Phase 2+."
      />
    </RoutePermissionGate>
  );
}
