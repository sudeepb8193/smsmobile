import { Stack } from 'expo-router';
import { StaffProtectedGate } from '@/features/auth';

export default function StaffLayout() {
  return (
    <StaffProtectedGate>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="appointments/index" />
        <Stack.Screen name="appointments/my" />
        <Stack.Screen name="appointments/new" />
        <Stack.Screen name="appointments/[id]" />
        <Stack.Screen name="customers/[id]" />
        <Stack.Screen name="customers/new" />
        <Stack.Screen name="customers/merge" />
        <Stack.Screen name="customers/segments/index" />
        <Stack.Screen name="customers/segments/[segmentId]" />
        <Stack.Screen name="leads/index" />
        <Stack.Screen name="leads/all" />
        <Stack.Screen name="leads/my" />
        <Stack.Screen name="leads/follow-ups" />
        <Stack.Screen name="leads/[id]" />
        <Stack.Screen name="attendance/index" />
        <Stack.Screen name="attendance/my-attendance" />
        <Stack.Screen name="attendance/kiosk" />
        <Stack.Screen name="leave/index" />
        <Stack.Screen name="leave/my-leave" />
        <Stack.Screen name="leave/apply" />
        <Stack.Screen name="checkout/[appointmentId]" />
        <Stack.Screen name="settings/index" />
        <Stack.Screen name="organisations/index" />
        <Stack.Screen name="organisations/create" />
        <Stack.Screen name="organisations/[id]/index" />
        <Stack.Screen name="organisations/[id]/edit" />
        <Stack.Screen name="branches/index" />
        <Stack.Screen name="branches/create" />
        <Stack.Screen name="branches/[id]/index" />
        <Stack.Screen name="branches/[id]/edit" />
        <Stack.Screen name="roles/index" />
        <Stack.Screen name="roles/[roleId]/permissions" />
        <Stack.Screen name="roles/permissions" />
        <Stack.Screen name="roles/staff-overrides" />
        <Stack.Screen name="users/index" />
        <Stack.Screen name="users/[id]/index" />
        <Stack.Screen name="designations/index" />
        <Stack.Screen name="designations/[staffId]" />
        <Stack.Screen name="designations/my-services" />
        <Stack.Screen name="employees/index" />
        <Stack.Screen name="employees/create" />
        <Stack.Screen name="employees/me" />
        <Stack.Screen name="employees/[id]" />
        <Stack.Screen name="scheduling/index" />
        <Stack.Screen name="scheduling/my-schedule" />
        <Stack.Screen name="service-categories/index" />
        <Stack.Screen name="services/index" />
        <Stack.Screen name="services/create" />
        <Stack.Screen name="services/[id]/index" />
        <Stack.Screen name="services/[id]/edit" />
        <Stack.Screen name="service-packages/index" />
        <Stack.Screen name="service-packages/create" />
        <Stack.Screen name="service-packages/purchases" />
        <Stack.Screen name="service-packages/expiring" />
        <Stack.Screen name="service-packages/[id]/index" />
        <Stack.Screen name="service-packages/[id]/edit" />
        <Stack.Screen name="addons/index" />
        <Stack.Screen name="addons/[id]/index" />
        <Stack.Screen name="resources/index" />
        <Stack.Screen name="resources/types" />
        <Stack.Screen name="resources/instances" />
        <Stack.Screen name="resources/availability" />
        <Stack.Screen name="resources/maintenance" />
        <Stack.Screen name="resources/[id]/index" />
      </Stack>
    </StaffProtectedGate>
  );
}
