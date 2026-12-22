import { Stack } from 'expo-router';
import { CustomerProtectedGate } from '@/features/auth';

export default function CustomerLayout() {
  return (
    <CustomerProtectedGate>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="book" />
        <Stack.Screen name="packages/index" />
      </Stack>
    </CustomerProtectedGate>
  );
}
