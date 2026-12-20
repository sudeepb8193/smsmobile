import type { AuthenticatedUser } from '@/types';
import { createSmsApiClient } from '@/lib/api/client';
import { hasPermission } from '@/lib/permissions';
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

const superAdminUser: AuthenticatedUser = {
  id: 'sa-1',
  displayName: 'Platform Admin',
  email: 'sa@salonflow.test',
  organizationId: null,
  organizationName: null,
  organizationLogo: null,
  businessType: null,
  organization: null,
  status: 'active',
  role: 'Super Admin',
  roleSlug: 'super-admin',
  roles: ['super-admin'],
  permissions: [],
  effectivePermissions: [],
};

const branchManagerUser: AuthenticatedUser = {
  id: 'bm-1',
  displayName: 'Alex Manager',
  email: 'alex@salon.test',
  organizationId: 'org-1',
  organizationName: 'Luxe Salon',
  organizationLogo: null,
  businessType: 'salon',
  organization: { id: 'org-1', name: 'Luxe Salon' },
  status: 'active',
  role: 'Branch Manager',
  roleSlug: 'branch-manager',
  roles: ['branch-manager'],
  permissions: ['branches.view', 'staff.view'],
  effectivePermissions: [
    {
      permissionKey: 'staff.view',
      moduleCode: 'staff',
      action: 'view',
      label: 'View Staff',
      scope: 'own_branch',
      allowedBranchIds: ['br-1'],
      isAllBranches: false,
    },
  ],
};

describe('Organization & Branch Context Handling', () => {
  beforeEach(async () => {
    await useAuthStore.getState().logout(new AuthSecureStorage(createMemoryBackend()));
  });

  it('resets selected branch when switching organizations and persists context to SecureStore', async () => {
    const storage = new AuthSecureStorage(createMemoryBackend());
    await useAuthStore.getState().applySession(
      { user: superAdminUser, accessToken: 'acc-1', refreshToken: 'ref-1' },
      storage,
    );

    await useBranchStore.getState().setSelectedOrganization({ id: 'org-1', name: 'Org One' }, storage);
    await useBranchStore.getState().setSelectedBranch({ id: 'br-1', name: 'Main Branch' }, 'org-1', storage);

    expect(useBranchStore.getState().selectedOrganization?.id).toBe('org-1');
    expect(useBranchStore.getState().selectedBranch?.id).toBe('br-1');

    await useBranchStore.getState().setSelectedOrganization({ id: 'org-2', name: 'Org Two' }, storage);
    expect(useBranchStore.getState().selectedOrganization?.id).toBe('org-2');
    expect(useBranchStore.getState().selectedBranch).toBeNull();
    expect(await storage.getActiveOrganizationId()).toBe('org-2');
    expect(await storage.getActiveBranchId('org-1')).toBeNull();
  });

  it('restores session via refresh token and handles expired refresh token safely', async () => {
    const storage = new AuthSecureStorage(createMemoryBackend());
    await storage.setTokens({ accessToken: 'old-acc', refreshToken: 'valid-ref' });
    await storage.setActiveBranchId('br-1', 'org-1');

    const mockClient = createSmsApiClient({ storage });
    mockClient.post = jest.fn().mockResolvedValue({
      user: branchManagerUser,
      accessToken: 'new-acc',
      refreshToken: 'new-ref',
    });

    await useAuthStore.getState().restoreSession(mockClient, storage);
    expect(useAuthStore.getState().status).toBe('AUTHENTICATED');
    expect(useAuthStore.getState().user?.id).toBe('bm-1');
    expect(useBranchStore.getState().selectedOrganization?.id).toBe('org-1');
    expect(useBranchStore.getState().selectedBranch?.id).toBe('br-1');

    (mockClient.post as jest.Mock).mockRejectedValueOnce(new Error('Invalid or expired refresh token'));
    await useAuthStore.getState().restoreSession(mockClient, storage);
    expect(useAuthStore.getState().status).toBe('SESSION_EXPIRED');
    expect(useAuthStore.getState().user).toBeNull();
    expect(await storage.getRefreshToken()).toBeNull();
  });

  it('invalidates branch-scoped queries when active branch changes without wiping auth queries', async () => {
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries').mockResolvedValue();
    const storage = new AuthSecureStorage(createMemoryBackend());

    await useBranchStore
      .getState()
      .setSelectedOrganization({ id: 'org-1', name: 'Org One' }, storage);
    await useBranchStore
      .getState()
      .setSelectedBranch({ id: 'br-1', name: 'Branch 1' }, 'org-1', storage);
    await useBranchStore
      .getState()
      .setSelectedBranch({ id: 'br-2', name: 'Branch 2' }, 'org-1', storage);

    expect(invalidateSpy).toHaveBeenCalledTimes(2);
    invalidateSpy.mockRestore();
  });

  it('evaluates branch-scoped permissions accurately across allowed and disallowed branches', () => {
    expect(hasPermission(branchManagerUser, 'staff.view', 'br-1')).toBe(true);
    expect(hasPermission(branchManagerUser, 'staff.view', 'br-2')).toBe(false);
    expect(hasPermission(superAdminUser, 'staff.view', 'br-2')).toBe(true);
  });
});
