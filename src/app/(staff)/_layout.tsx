import { Stack } from 'expo-router';
import { StaffProtectedGate } from '@/features/auth';

export default function StaffLayout() {
  return (
    <StaffProtectedGate>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="appointments/new" />
        <Stack.Screen name="appointments/[id]" />
        <Stack.Screen name="customers/[id]" />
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
      </Stack>
    </StaffProtectedGate>
  );
}
