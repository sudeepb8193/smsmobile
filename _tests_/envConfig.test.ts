import Constants from 'expo-constants';
import { resolveRuntimeConfig } from '@/config/env';

describe('Mobile runtime env host auto-resolution', () => {
  const originalBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  const originalHostUri = Constants.expoConfig?.hostUri;

  afterEach(() => {
    process.env.EXPO_PUBLIC_API_BASE_URL = originalBaseUrl;
    if (Constants.expoConfig) {
      (Constants.expoConfig as { hostUri?: string }).hostUri = originalHostUri;
    }
  });

  it('replaces a stale LAN IP with live Expo Metro hostUri in development', () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'http://10.87.254.198:3000';
    if (Constants.expoConfig) {
      (Constants.expoConfig as { hostUri?: string }).hostUri = '192.168.1.16:8081';
    }

    const cfg = resolveRuntimeConfig({ env: 'development' });
    expect(cfg.apiBaseUrl).toBe('http://192.168.1.16:3000');
    expect(cfg.apiUrl).toBe('http://192.168.1.16:3000/sms');
  });

  it('preserves Android emulator host 10.0.2.2 and explicit production URLs', () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'http://10.0.2.2:3000';
    if (Constants.expoConfig) {
      (Constants.expoConfig as { hostUri?: string }).hostUri = '192.168.1.16:8081';
    }

    const devCfg = resolveRuntimeConfig({ env: 'development' });
    expect(devCfg.apiUrl).toBe('http://10.0.2.2:3000/sms');

    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.salonflow.example';
    const prodCfg = resolveRuntimeConfig({ env: 'production' });
    expect(prodCfg.apiUrl).toBe('https://api.salonflow.example/sms');
  });
});
