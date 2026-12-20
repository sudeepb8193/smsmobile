import { Stack } from 'expo-router';

export default function CustomerBookingFlowLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="service" />
      <Stack.Screen name="staff" />
      <Stack.Screen name="slot" />
      <Stack.Screen name="confirm" />
      <Stack.Screen name="pay" />
    </Stack>
  );
}
