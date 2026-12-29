import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SMSButton, SMSSkeletonListItem } from '@/components/ui';
import { FeaturePlaceholderScreen, RoutePermissionGate } from '@/features/auth';

export function StaffCalendarScreen() {
  const router = useRouter();
  const { can, canAccessRoute } = usePermission();

  const canManageAppointments = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
    ],
    requiredPermission: 'appointments.view',
  });
  const canViewMyAppointments = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
    ],
    requiredAnyPermissions: ['appointments.view', 'appointments.view_own'],
  });
  const canCreate = can('appointments.create');

  return (
    <RoutePermissionGate
      title="Calendar"
      policy={{
        requiredAnyPermissions: [
          'appointments.view',
          'appointments.view_own',
          'staff_schedule.view',
        ],
      }}
    >
      <FeaturePlaceholderScreen
        title="Appointment Calendar"
        moduleTag="Module 19 • Calendar"
        description="Launch Module 18 Appointment Management or Staff Bookings from below."
      >
        <SMSSkeletonListItem style={{ marginBottom: 14 }} />
        <View style={{ gap: 10 }}>
          {canManageAppointments ? (
            <SMSButton
              title="Open Appointments Workspace"
              variant="primary"
              onPress={() => router.push('/(staff)/appointments' as never)}
              fullWidth
            />
          ) : null}
          {canViewMyAppointments ? (
            <SMSButton
              title="My Appointments"
              variant="secondary"
              onPress={() => router.push('/(staff)/appointments/my' as never)}
              fullWidth
            />
          ) : null}
          {canCreate ? (
            <SMSButton
              title="Create Appointment"
              variant="outline"
              onPress={() => router.push('/(staff)/appointments/new' as never)}
              fullWidth
            />
          ) : null}
        </View>
      </FeaturePlaceholderScreen>
    </RoutePermissionGate>
  );
}
