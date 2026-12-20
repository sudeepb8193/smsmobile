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
  const envBaseUrl = overrides?.apiBaseUrl ?? process.env.EXPO_PUBLIC_API_BASE_URL ?? '';

  // Never hardcode staging/production URLs; only fall back to localhost in local development.
  const apiBaseUrl = envBaseUrl.trim() || (env === 'development' ? 'http://localhost:3000' : '');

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
