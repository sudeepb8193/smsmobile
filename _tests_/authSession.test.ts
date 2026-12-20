import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import type { AuthenticatedUser } from '@/types';
import { createSmsApiClient } from '@/lib/api/client';
import { queryClient } from '@/lib/query/queryClient';
import { AuthSecureStorage, type SecureStorageBackend } from '@/lib/storage/secureStore';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';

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

const ownerUser: AuthenticatedUser = {
  id: 'owner-1',
  displayName: 'Olivia Owner',
  email: 'olivia@salonflow.test',
  organizationId: 'org-1',
  organizationName: 'SalonFlow',
  organizationLogo: null,
  businessType: 'salon',
  organization: { id: 'org-1', name: 'SalonFlow', onboardingStep: 3, status: 'onboarding' },
  status: 'active',
  role: 'Owner',
  roleSlug: 'owner',
  roles: ['owner'],
  permissions: ['branches.view'],
  effectivePermissions: [],
};

describe('Auth Session Lifecycle, Refresh Rotation & Logout', () => {
  beforeEach(async () => {
    await useAuthStore.getState().logout(new AuthSecureStorage(createMemoryBackend()));
    queryClient.clear();
  });

  it('transitions from INITIALIZING -> UNAUTHENTICATED when SecureStore has no refresh token', async () => {
    const storage = new AuthSecureStorage(createMemoryBackend());
    const client = createSmsApiClient({ storage });

    await useAuthStore.getState().restoreSession(client, storage);
    expect(useAuthStore.getState().status).toBe('UNAUTHENTICATED');
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('resolves requiresOnboarding=true for an Owner whose organization status is onboarding', async () => {
    const storage = new AuthSecureStorage(createMemoryBackend());
    const client = createSmsApiClient({ storage });
    client.get = jest.fn().mockResolvedValue({
      id: 'org-1',
      name: 'SalonFlow',
      status: 'onboarding',
      onboardingStep: 3,
    });

    await useAuthStore.getState().applySession(
      { user: ownerUser, accessToken: 'acc-1', refreshToken: 'ref-1' },
      storage,
      client,
    );

    expect(useAuthStore.getState().status).toBe('AUTHENTICATED');
    expect(useAuthStore.getState().requiresOnboarding).toBe(true);
  });

  it('retries TOKEN_EXPIRED 401 after rotating access/refresh tokens via /auth/refresh', async () => {
    const storage = new AuthSecureStorage(createMemoryBackend());
    await storage.setTokens({ accessToken: 'expired-acc', refreshToken: 'old-ref' });

    const client = createSmsApiClient({ baseURL: 'http://localhost:3000/sms', storage });
    client.http.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      if (config.headers.get('Authorization') === 'Bearer expired-acc') {
        return Promise.reject({
          isAxiosError: true,
          config,
          message: 'Expired',
          response: {
            status: 401,
            data: {
              success: false,
              error: { code: 'TOKEN_EXPIRED', message: 'Access token has expired' },
            },
          },
        });
      }
      return {
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
        data: { success: true, statusCode: 200, data: { email: 'olivia@salonflow.test' } },
      };
    };

    client.refreshHttp.defaults.adapter = async (config: InternalAxiosRequestConfig) => ({
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
      data: {
        success: true,
        statusCode: 200,
        data: {
          accessToken: 'rotated-acc',
          refreshToken: 'rotated-ref',
          user: ownerUser,
        },
      },
    });

    const profile = await client.get<{ email: string }>('/auth/me');
    expect(profile.email).toBe('olivia@salonflow.test');
    expect(await storage.getAccessToken()).toBe('rotated-acc');
    expect(await storage.getRefreshToken()).toBe('rotated-ref');
  });

  it('clears tokens, branch store, and React Query cache completely on logout', async () => {
    const storage = new AuthSecureStorage(createMemoryBackend());
    queryClient.setQueryData(['branches', 'list'], [{ id: 'br-1' }]);

    await useAuthStore.getState().applySession(
      { user: { ...ownerUser, role: 'Customer', roleSlug: 'customer', roles: ['customer'] }, accessToken: 'acc', refreshToken: 'ref' },
      storage,
    );
    await useBranchStore.getState().setSelectedBranch({ id: 'br-1', name: 'Main' }, 'org-1', storage);

    await useAuthStore.getState().logout(storage);

    expect(useAuthStore.getState().status).toBe('UNAUTHENTICATED');
    expect(useAuthStore.getState().user).toBeNull();
    expect(useBranchStore.getState().selectedOrganization).toBeNull();
    expect(useBranchStore.getState().selectedBranch).toBeNull();
    expect(await storage.getAccessToken()).toBeNull();
    expect(await storage.getRefreshToken()).toBeNull();
    expect(queryClient.getQueryData(['branches', 'list'])).toBeUndefined();
  });
});
