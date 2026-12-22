import Constants from 'expo-constants';

export type AppEnvironment = 'development' | 'staging' | 'production';

export interface MobileRuntimeConfig {
  env: AppEnvironment;
  apiBaseUrl: string;
  apiPrefix: string;
  apiUrl: string;
  requestTimeoutMs: number;
  enableDiagnosticLogs: boolean;
}

export const DEFAULT_API_PREFIX = 'sms';
export const DEFAULT_REQUEST_TIMEOUT_MS = 15000;

function isPrivateLanIpv4(hostname: string): boolean {
  if (hostname === '10.0.2.2' || hostname === '10.0.3.2') {
    return false;
  }
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  const match172 = /^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(hostname);
  if (match172) {
    const secondOctet = Number(match172[1]);
    return secondOctet >= 16 && secondOctet <= 31;
  }
  return false;
}

function getExpoMetroHostIp(): string | null {
  try {
    const extraExpoClient = (
      Constants.manifest2 as { extra?: { expoClient?: { hostUri?: string } } } | null
    )?.extra?.expoClient?.hostUri;
    const rawHostUri = Constants.expoConfig?.hostUri ?? extraExpoClient;
    if (!rawHostUri || typeof rawHostUri !== 'string') return null;

    const hostWithoutProtocol = rawHostUri.replace(/^[a-z]+:\/\//i, '');
    const hostPart = hostWithoutProtocol.split('/')[0]?.split(':')[0]?.trim() ?? '';
    return isPrivateLanIpv4(hostPart) ? hostPart : null;
  } catch {
    return null;
  }
}

export function normalizeApiPrefix(prefix?: string): string {
  const cleaned = (prefix || DEFAULT_API_PREFIX).replace(/^\/+|\/+$/g, '');
  return cleaned || DEFAULT_API_PREFIX;
}

export function normalizeApiUrl(rawBaseUrl: string, apiPrefix = DEFAULT_API_PREFIX): string {
  const cleanBase = rawBaseUrl.trim().replace(/\/+$/, '');
  const prefix = normalizeApiPrefix(apiPrefix);
  const suffix = `/${prefix}`;
  if (!cleanBase) {
    return suffix;
  }
  return cleanBase.endsWith(suffix) ? cleanBase : `${cleanBase}${suffix}`;
}

export function resolveAppEnvironment(rawEnv?: string): AppEnvironment {
  if (rawEnv === 'production' || rawEnv === 'staging' || rawEnv === 'development') {
    return rawEnv;
  }
  const isDev = (globalThis as { __DEV__?: boolean }).__DEV__;
  return isDev ? 'development' : 'production';
}

export function resolveRuntimeConfig(
  overrides?: Partial<Pick<MobileRuntimeConfig, 'env' | 'apiBaseUrl' | 'apiPrefix' | 'requestTimeoutMs'>>,
): MobileRuntimeConfig {
  const env = overrides?.env ?? resolveAppEnvironment(process.env.EXPO_PUBLIC_APP_ENV);
  const apiPrefix = normalizeApiPrefix(overrides?.apiPrefix ?? process.env.EXPO_PUBLIC_API_PREFIX);
  const explicitOverrideBaseUrl = overrides?.apiBaseUrl;
  const rawEnvBaseUrl = explicitOverrideBaseUrl ?? process.env.EXPO_PUBLIC_API_BASE_URL ?? '';
  let apiBaseUrl = rawEnvBaseUrl.trim();

  if (env === 'development' && !explicitOverrideBaseUrl) {
    const metroHostIp = getExpoMetroHostIp();
    if (!apiBaseUrl || apiBaseUrl.toLowerCase() === 'auto') {
      apiBaseUrl = metroHostIp ? `http://${metroHostIp}:3000` : 'http://localhost:3000';
    } else if (metroHostIp) {
      try {
        const parsed = new URL(apiBaseUrl);
        if (isPrivateLanIpv4(parsed.hostname) && parsed.hostname !== metroHostIp) {
          parsed.hostname = metroHostIp;
          apiBaseUrl = parsed.toString().replace(/\/+$/, '');
        }
      } catch {
        // Keep invalid or non-URL value intact
      }
    }
  } else if (!apiBaseUrl && env === 'development') {
    // Never hardcode staging/production URLs; only fall back to localhost in local development.
    apiBaseUrl = 'http://localhost:3000';
  }

  const parsedTimeout = Number(process.env.EXPO_PUBLIC_REQUEST_TIMEOUT_MS);
  const requestTimeoutMs =
    overrides?.requestTimeoutMs ??
    (Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : DEFAULT_REQUEST_TIMEOUT_MS);

  return {
    env,
    apiBaseUrl,
    apiPrefix,
    apiUrl: normalizeApiUrl(apiBaseUrl, apiPrefix),
    requestTimeoutMs,
    enableDiagnosticLogs: env === 'development',
  };
}

export const runtimeConfig = resolveRuntimeConfig();
