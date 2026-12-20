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
        <Stack.Screen name="attendance" />
        <Stack.Screen name="leave/index" />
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
      </Stack>
    </StaffProtectedGate>
  );
}
