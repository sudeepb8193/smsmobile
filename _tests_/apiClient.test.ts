import { AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { resolveRuntimeConfig } from '@/config';
import { createSmsApiClient } from '@/lib/api/client';
import { AuthSecureStorage, type SecureStorageBackend } from '@/lib/storage/secureStore';

function createMemoryBackend(): SecureStorageBackend {
  const map = new Map<string, string>();
  return {
    getItemAsync: async (k) => map.get(k) ?? null,
    setItemAsync: async (k, v) => {
      map.set(k, v);
    },
    deleteItemAsync: async (k) => {
      map.delete(k);
    },
  };
}

describe('API Client Configuration & Refresh Coordination', () => {
  it('resolves base URL with /sms prefix without duplicating it', () => {
    const cfg1 = resolveRuntimeConfig({ env: 'development', apiBaseUrl: 'http://localhost:3000' });
    expect(cfg1.apiUrl).toBe('http://localhost:3000/sms');

    const cfg2 = resolveRuntimeConfig({
      env: 'staging',
      apiBaseUrl: 'https://staging.salonflow.example/sms/',
    });
    expect(cfg2.apiUrl).toBe('https://staging.salonflow.example/sms');
  });

  it('attaches Authorization, x-organization-id, and x-branch-id headers and unwraps NestJS envelope', async () => {
    const storage = new AuthSecureStorage(createMemoryBackend());
    await storage.setTokens({ accessToken: 'tok-1', refreshToken: 'ref-1' });

    const capturedHeaders: Record<string, string> = {};
    const client = createSmsApiClient({
      baseURL: 'http://localhost:3000/sms',
      storage,
      tenantContext: {
        getOrganizationId: () => 'org-111',
        getBranchId: () => 'br-222',
      },
    });

    const adapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
      capturedHeaders.authorization = String(config.headers.get('Authorization'));
      capturedHeaders.org = String(config.headers.get('x-organization-id'));
      capturedHeaders.branch = String(config.headers.get('x-branch-id'));
      return {
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
        data: { success: true, statusCode: 200, message: 'OK', data: { ok: true } },
      };
    };

    client.http.defaults.adapter = adapter;

    const result = await client.get<{ ok: boolean }>('/branches');
    expect(result).toEqual({ ok: true });
    expect(capturedHeaders.authorization).toBe('Bearer tok-1');
    expect(capturedHeaders.org).toBe('org-111');
    expect(capturedHeaders.branch).toBe('br-222');
  });

  it('deduplicates concurrent 401 token refresh calls (single-flight) and retries requests', async () => {
    const storage = new AuthSecureStorage(createMemoryBackend());
    await storage.setTokens({ accessToken: 'expired-tok', refreshToken: 'valid-ref' });

    const onTokensRefreshed = jest.fn();
    const client = createSmsApiClient({
      baseURL: 'http://localhost:3000/sms',
      storage,
      callbacks: { onTokensRefreshed },
    });

    let refreshAttempts = 0;
    client.http.defaults.adapter = async (config) => {
      const auth = String(config.headers.get('Authorization'));
      if (auth === 'Bearer expired-tok') {
        return Promise.reject({
          isAxiosError: true,
          config,
          message: 'Unauthorized',
          response: {
            status: 401,
            data: { success: false, error: { code: 'TOKEN_INVALID', message: 'Expired' } },
          },
        });
      }
      return {
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
        data: { success: true, statusCode: 200, data: { url: config.url, auth } },
      };
    };

    client.refreshHttp.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      if (config.url === '/auth/refresh') {
        refreshAttempts += 1;
        await new Promise((r) => setTimeout(r, 15));
        return {
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
          data: {
            success: true,
            statusCode: 200,
            data: {
              accessToken: 'fresh-tok',
              refreshToken: 'fresh-ref',
              user: { id: 'u1' },
            },
          },
        };
      }
      throw new Error(`Unexpected refreshHttp adapter call: ${config.url}`);
    };

    const [resA, resB] = await Promise.all([
      client.get<{ url: string; auth: string }>('/branches'),
      client.get<{ url: string; auth: string }>('/auth/me'),
    ]);

    expect(refreshAttempts).toBe(1);
    expect(onTokensRefreshed).toHaveBeenCalledTimes(1);
    expect(resA.auth).toBe('Bearer fresh-tok');
    expect(resB.auth).toBe('Bearer fresh-tok');
    expect(await storage.getAccessToken()).toBe('fresh-tok');
    expect(await storage.getRefreshToken()).toBe('fresh-ref');
  });

  it('clears tokens and notifies onAuthFailure immediately when account is deactivated', async () => {
    const storage = new AuthSecureStorage(createMemoryBackend());
    await storage.setTokens({ accessToken: 'tok-1', refreshToken: 'ref-1' });
    const onAuthFailure = jest.fn();

    const client = createSmsApiClient({
      baseURL: 'http://localhost:3000/sms',
      storage,
      callbacks: { onAuthFailure },
    });

    client.http.defaults.adapter = async (config) =>
      Promise.reject({
        isAxiosError: true,
        config,
        message: 'Account deactivated',
        response: {
          status: 401,
          data: {
            success: false,
            error: { code: 'ACCOUNT_DEACTIVATED', message: 'Deactivated by admin' },
          },
        },
      });

    await expect(client.get('/branches')).rejects.toMatchObject({
      code: 'ACCOUNT_DEACTIVATED',
      isAuthError: true,
    });

    expect(onAuthFailure).toHaveBeenCalledTimes(1);
    expect(await storage.getAccessToken()).toBeNull();
    expect(await storage.getRefreshToken()).toBeNull();
  });
});
