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
      </Stack>
    </StaffProtectedGate>
  );
}
