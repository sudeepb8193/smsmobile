import { Platform } from 'react-native';
import {
  AndroidImportance,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { logger } from '@/lib/logger';

export async function requestNotificationPermissions(): Promise<boolean> {
  const existing = await getPermissionsAsync();
  if (existing.status === 'granted') {
    return true;
  }
  const requested = await requestPermissionsAsync();
  return requested.status === 'granted';
}

export async function configureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync('default', {
    name: 'SalonFlow Notifications',
    importance: AndroidImportance.DEFAULT,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#7E22CE',
  });
}

export async function getExpoPushTokenSafe(projectId?: string): Promise<string | null> {
  try {
    const granted = await requestNotificationPermissions();
    if (!granted) return null;
    await configureAndroidNotificationChannel();
    const token = await getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    return token.data;
  } catch (err) {
    logger.warn('Unable to acquire Expo push token', { err });
    return null;
  }
}
