import {
  EntityTypes,
  getCalendarsAsync,
  requestCalendarPermissionsAsync,
} from 'expo-calendar';

export type DeviceCalendar = Awaited<ReturnType<typeof getCalendarsAsync>>[number];

export async function requestCalendarPermission(): Promise<boolean> {
  const { status } = await requestCalendarPermissionsAsync();
  return status === 'granted';
}

export async function getWritableDeviceCalendars(): Promise<DeviceCalendar[]> {
  const granted = await requestCalendarPermission();
  if (!granted) return [];

  const calendars = await getCalendarsAsync(EntityTypes.EVENT);
  return calendars.filter((cal) => cal.allowsModifications);
}
