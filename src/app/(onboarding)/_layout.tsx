import { Stack } from 'expo-router';
import { OnboardingProtectedGate } from '@/features/auth';

export default function OnboardingLayout() {
  return (
    <OnboardingProtectedGate>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="business" />
        <Stack.Screen name="contact" />
        <Stack.Screen name="address" />
        <Stack.Screen name="regional" />
        <Stack.Screen name="hours" />
      </Stack>
    </OnboardingProtectedGate>
  );
}
