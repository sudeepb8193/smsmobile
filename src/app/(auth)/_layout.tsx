import { Stack } from 'expo-router';
import { PublicAuthGate } from '@/features/auth';

export default function AuthLayout() {
  return (
    <PublicAuthGate>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="verify-otp" />
        <Stack.Screen name="accept-invite" />
      </Stack>
    </PublicAuthGate>
  );
}
