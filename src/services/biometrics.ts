import * as LocalAuthentication from 'expo-local-authentication';

export async function isBiometricAuthAvailable(): Promise<boolean> {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  if (!hasHardware) return false;
  return LocalAuthentication.isEnrolledAsync();
}

export async function authenticateWithBiometrics(
  promptMessage = 'Authenticate to continue',
): Promise<boolean> {
  const available = await isBiometricAuthAvailable();
  if (!available) return false;

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: 'Use Password',
    disableDeviceFallback: false,
  });

  return result.success;
}
