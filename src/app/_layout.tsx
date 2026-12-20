import { Stack } from 'expo-router';
import { AppProviders } from '@/features/auth';

export default function RootLayout() {
  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(staff)" />
        <Stack.Screen name="(customer)" />
        <Stack.Screen name="unauthorized" />
        <Stack.Screen name="+not-found" />
      </Stack>
    </AppProviders>
  );
}
