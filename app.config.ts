import type { ConfigContext, ExpoConfig } from 'expo/config';

const APP_ENV = process.env.EXPO_PUBLIC_APP_ENV ?? 'development';

const ENV_SUFFIX =
  APP_ENV === 'production' ? '' : APP_ENV === 'staging' ? ' (Staging)' : ' (Dev)';

const BUNDLE_SUFFIX =
  APP_ENV === 'production' ? '' : APP_ENV === 'staging' ? '.staging' : '.dev';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: `SalonFlow Pro${ENV_SUFFIX}`,
  slug: 'sms-mobile',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'salonflow',
  userInterfaceStyle: 'automatic',
  icon: './assets/icons/icon.png',
  ios: {
    supportsTablet: true,
    bundleIdentifier: `com.sms.salonflow${BUNDLE_SUFFIX}`,
    infoPlist: {
      NSCameraUsageDescription:
        'SalonFlow Pro uses your camera to capture profile photos and operational media.',
      NSPhotoLibraryUsageDescription:
        'SalonFlow Pro accesses your photo library for profile and service image uploads.',
      NSLocationWhenInUseUsageDescription:
        'SalonFlow Pro uses your location to verify branch attendance check-in.',
      NSCalendarsUsageDescription:
        'SalonFlow Pro syncs salon appointments with your device calendar.',
      NSFaceIDUsageDescription:
        'SalonFlow Pro uses Face ID for quick and secure sign-in.',
    },
  },
  android: {
    package: `com.sms.salonflow${BUNDLE_SUFFIX}`,
    adaptiveIcon: {
      foregroundImage: './assets/icons/adaptive-icon.png',
      backgroundColor: '#581C87',
    },
    permissions: [
      'INTERNET',
      'ACCESS_NETWORK_STATE',
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
      'USE_BIOMETRIC',
      'USE_FINGERPRINT',
      'CAMERA',
      'READ_CALENDAR',
      'WRITE_CALENDAR',
    ],
  },
  web: {
    bundler: 'metro',
    favicon: './assets/icons/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-image',
    'expo-status-bar',
    'expo-sqlite',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        resizeMode: 'contain',
        backgroundColor: '#3B0764',
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/icons/notification-icon.png',
        color: '#7E22CE',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Allow SalonFlow Pro to access your photos for media uploads.',
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Allow SalonFlow Pro to verify branch location during staff check-in.',
      },
    ],
    [
      'expo-local-authentication',
      {
        faceIDPermission: 'Allow SalonFlow Pro to use Face ID for secure authentication.',
      },
    ],
    [
      'expo-camera',
      {
        cameraPermission: 'Allow SalonFlow Pro to access your camera for photos and scanning.',
      },
    ],
    [
      'expo-calendar',
      {
        calendarPermission: 'Allow SalonFlow Pro to sync appointments to your calendar.',
      },
    ],
  ],
  experiments: {
    // Disabled because OneDrive Files On-Demand reparse tags cause Expo's route scanner
    // to omit cloud-backed route files from .expo/types/router.d.ts.
    typedRoutes: false,
  },
  extra: {
    appEnv: APP_ENV,
    eas: {
      projectId: '00000000-0000-0000-0000-000000000001',
    },
  },
});
