import { AuthSecureStorage, type SecureStorageBackend } from '@/lib/storage/secureStore';

function createMemoryBackend(): SecureStorageBackend {
  const map = new Map<string, string>();
  return {
    getItemAsync: async (key) => map.get(key) ?? null,
    setItemAsync: async (key, value) => {
      map.set(key, value);
    },
    deleteItemAsync: async (key) => {
      map.delete(key);
    },
  };
}

describe('Authentication SecureStore Abstraction', () => {
  it('stores, retrieves, and clears access and refresh tokens', async () => {
    const storage = new AuthSecureStorage(createMemoryBackend());

    await storage.setTokens({ accessToken: 'acc-123', refreshToken: 'ref-456' });
    expect(await storage.getAccessToken()).toBe('acc-123');
    expect(await storage.getRefreshToken()).toBe('ref-456');

    await storage.clearTokens();
    expect(await storage.getAccessToken()).toBeNull();
    expect(await storage.getRefreshToken()).toBeNull();
  });

  it('scopes branch IDs by organization ID and clears full session safely', async () => {
    const storage = new AuthSecureStorage(createMemoryBackend());

    await storage.setActiveOrganizationId('org-1');
    await storage.setActiveBranchId('branch-a', 'org-1');
    await storage.setActiveBranchId('branch-b', 'org-2');

    expect(await storage.getActiveOrganizationId()).toBe('org-1');
    expect(await storage.getActiveBranchId('org-1')).toBe('branch-a');
    expect(await storage.getActiveBranchId('org-2')).toBe('branch-b');

    await storage.clearSession('org-1');
    expect(await storage.getActiveOrganizationId()).toBeNull();
    expect(await storage.getActiveBranchId('org-1')).toBeNull();
    expect(await storage.getActiveBranchId('org-2')).toBe('branch-b');
  });
});
