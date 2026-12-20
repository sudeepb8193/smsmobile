import {
  create as createAxiosInstance,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import type { AuthSessionPayload } from '@/types';
import { runtimeConfig } from '@/config';
import { logger } from '@/lib/logger';
import { secureStore, type AuthSecureStorage } from '@/lib/storage/secureStore';
import { API_ENDPOINTS } from './endpoints';
import { ACCOUNT_BLOCKED_CODES, normalizeApiError, type SmsApiError } from './errors';

export interface TenantContextGetter {
  getOrganizationId: () => string | null;
  getBranchId: () => string | null;
}

export interface ApiClientCallbacks {
  onTokensRefreshed?: (session: AuthSessionPayload) => void;
  onAuthFailure?: (error: SmsApiError) => void;
}

export interface CreateSmsApiClientOptions {
  baseURL?: string;
  timeout?: number;
  storage?: AuthSecureStorage;
  tenantContext?: TenantContextGetter;
  callbacks?: ApiClientCallbacks;
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export interface SmsApiClient {
  http: AxiosInstance;
  refreshHttp: AxiosInstance;
  get<T>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T>;
  put<T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T>;
  patch<T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T>;
  delete<T>(url: string, config?: AxiosRequestConfig): Promise<T>;
  updateCallbacks(callbacks: ApiClientCallbacks): void;
  updateTenantContext(tenantContext: TenantContextGetter): void;
}

function unwrapTransformPayload<T>(payload: unknown): T {
  if (
    payload &&
    typeof payload === 'object' &&
    'success' in payload &&
    (payload as { success?: unknown }).success === true &&
    'data' in payload
  ) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

function isAuthLifecycleRoute(url?: string): boolean {
  if (!url) return false;
  return (
    url.includes(API_ENDPOINTS.AUTH.LOGIN) ||
    url.includes(API_ENDPOINTS.AUTH.REGISTER) ||
    url.includes(API_ENDPOINTS.AUTH.REFRESH)
  );
}

export function createSmsApiClient(options: CreateSmsApiClientOptions = {}): SmsApiClient {
  const storage = options.storage ?? secureStore;
  const baseURL = options.baseURL ?? runtimeConfig.apiUrl;
  const timeout = options.timeout ?? runtimeConfig.requestTimeoutMs;
  let tenantContext = options.tenantContext;
  let callbacks = options.callbacks ?? {};
  let refreshPromise: Promise<string> | null = null;

  const http = createAxiosInstance({
    baseURL,
    timeout,
    headers: { Accept: 'application/json' },
  });

  const refreshHttp = createAxiosInstance({
    baseURL,
    timeout,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  });

  async function executeSingleFlightRefresh(): Promise<string> {
    if (refreshPromise) return refreshPromise;

    refreshPromise = (async () => {
      const storedRefreshToken = await storage.getRefreshToken();
      if (!storedRefreshToken) {
        throw normalizeApiError(new Error('No refresh token available'));
      }

      const response = await refreshHttp.post(API_ENDPOINTS.AUTH.REFRESH, {
        refreshToken: storedRefreshToken,
      });

      const session = unwrapTransformPayload<AuthSessionPayload>(response.data);
      if (!session?.accessToken) {
        throw normalizeApiError(new Error('Invalid refresh response from server'));
      }

      await storage.setTokens({
        accessToken: session.accessToken,
        refreshToken: session.refreshToken || storedRefreshToken,
      });

      callbacks.onTokensRefreshed?.(session);
      return session.accessToken;
    })().finally(() => {
      refreshPromise = null;
    });

    return refreshPromise;
  }

  http.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
    const isFormData = typeof FormData !== 'undefined' && config.data instanceof FormData;
    if (!isFormData && !config.headers.has('Content-Type')) {
      config.headers.set('Content-Type', 'application/json');
    }

    if (!config.headers.has('Authorization')) {
      const token = await storage.getAccessToken();
      if (token) {
        config.headers.set('Authorization', `Bearer ${token}`);
      }
    }

    const orgId =
      tenantContext?.getOrganizationId() ?? (await storage.getActiveOrganizationId());
    if (orgId && !config.headers.has('x-organization-id')) {
      config.headers.set('x-organization-id', orgId);
    }

    const branchId =
      tenantContext?.getBranchId() ?? (await storage.getActiveBranchId(orgId));
    if (branchId && !config.headers.has('x-branch-id')) {
      config.headers.set('x-branch-id', branchId);
    }

    logger.debug('API request', {
      method: (config.method || 'GET').toUpperCase(),
      url: config.url,
      hasOrgHeader: config.headers.has('x-organization-id'),
      hasBranchHeader: config.headers.has('x-branch-id'),
    });

    return config;
  });

  http.interceptors.response.use(
    (response) => response,
    async (rawError) => {
      const originalRequest = rawError.config as RetryableRequestConfig | undefined;
      const normalized = normalizeApiError(rawError);

      if (
        normalized.statusCode === 401 &&
        originalRequest &&
        !originalRequest._retry &&
        !isAuthLifecycleRoute(originalRequest.url)
      ) {
        if (ACCOUNT_BLOCKED_CODES.has(normalized.code)) {
          await storage.clearTokens();
          callbacks.onAuthFailure?.(normalized);
          return Promise.reject(normalized);
        }

        originalRequest._retry = true;
        try {
          const nextAccessToken = await executeSingleFlightRefresh();
          originalRequest.headers.set('Authorization', `Bearer ${nextAccessToken}`);
          return http.request(originalRequest);
        } catch (refreshErr) {
          const normalizedRefreshErr = normalizeApiError(refreshErr);
          await storage.clearTokens();
          callbacks.onAuthFailure?.(normalizedRefreshErr);
          return Promise.reject(normalizedRefreshErr);
        }
      }

      logger.warn('API request failed', {
        statusCode: normalized.statusCode,
        code: normalized.code,
        url: originalRequest?.url,
      });

      return Promise.reject(normalized);
    },
  );

  return {
    http,
    refreshHttp,
    async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
      const res = await http.get(url, config);
      return unwrapTransformPayload<T>(res.data);
    },
    async post<T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T> {
      const res = await http.post(url, body, config);
      return unwrapTransformPayload<T>(res.data);
    },
    async put<T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T> {
      const res = await http.put(url, body, config);
      return unwrapTransformPayload<T>(res.data);
    },
    async patch<T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T> {
      const res = await http.patch(url, body, config);
      return unwrapTransformPayload<T>(res.data);
    },
    async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
      const res = await http.delete(url, config);
      return unwrapTransformPayload<T>(res.data);
    },
    updateCallbacks(nextCallbacks: ApiClientCallbacks) {
      callbacks = nextCallbacks;
    },
    updateTenantContext(nextTenantContext: TenantContextGetter) {
      tenantContext = nextTenantContext;
    },
  };
}

export const apiClient = createSmsApiClient();
