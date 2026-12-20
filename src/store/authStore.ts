import { create } from 'zustand';
import type { AuthenticatedUser, AuthSessionPayload, OrganizationSummary } from '@/types';
import { apiClient, type SmsApiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { isOwnerUser, isSuperAdminUser } from '@/lib/permissions';
import { clearTenantQueries, queryClient } from '@/lib/query/queryClient';
import { kvStorage } from '@/lib/storage/kv';
import { secureStore, type AuthSecureStorage } from '@/lib/storage/secureStore';
import { logger } from '@/lib/logger';
import { useBranchStore } from './branchStore';

export type AuthSessionStatus =
  | 'INITIALIZING'
  | 'UNAUTHENTICATED'
  | 'AUTHENTICATED'
  | 'SESSION_EXPIRED';

export interface AuthState {
  status: AuthSessionStatus;
  user: AuthenticatedUser | null;
  authError: string | null;
  requiresOnboarding: boolean;
  requiresProfileLinkVerification: boolean;
  setUser: (user: AuthenticatedUser | null) => void;
  setRequiresOnboarding: (requires: boolean) => void;
  setAuthError: (message: string | null) => void;
  markSessionExpired: (message?: string, storage?: AuthSecureStorage) => Promise<void>;
  applySession: (
    payload: AuthSessionPayload,
    storage?: AuthSecureStorage,
    client?: SmsApiClient,
  ) => Promise<void>;
  restoreSession: (client?: SmsApiClient, storage?: AuthSecureStorage) => Promise<void>;
  logout: (storage?: AuthSecureStorage) => Promise<void>;
}

let activeRestorePromise: Promise<void> | null = null;

async function resolveOwnerOnboardingRequirement(
  user: AuthenticatedUser,
  client: SmsApiClient,
): Promise<boolean> {
  if (!isOwnerUser(user) || isSuperAdminUser(user) || !user.organizationId) {
    return false;
  }
  try {
    const orgSetup = await client.get<OrganizationSummary>(API_ENDPOINTS.ORGANISATIONS.OWNER_SETUP);
    if (!orgSetup) return false;
    if (orgSetup.status === 'active') return false;
    if (typeof orgSetup.onboardingStep === 'number' && orgSetup.onboardingStep >= 5) {
      return false;
    }
    if (orgSetup.status === 'onboarding') return true;
    return false;
  } catch (err) {
    logger.debug('Skipping onboarding check after setup fetch failure', { err });
    return false;
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'INITIALIZING',
  user: null,
  authError: null,
  requiresOnboarding: false,
  requiresProfileLinkVerification: false,

  setUser: (user) =>
    set((state) => ({
      user,
      status: user ? 'AUTHENTICATED' : state.status,
    })),

  setRequiresOnboarding: (requiresOnboarding) => set({ requiresOnboarding }),

  setAuthError: (authError) => set({ authError }),

  markSessionExpired: async (
    message = 'Your session has expired. Please sign in again.',
    storage = secureStore,
  ) => {
    const orgId =
      useBranchStore.getState().selectedOrganization?.id ??
      useAuthStore.getState().user?.organizationId ??
      null;
    if (orgId) {
      kvStorage.remove(`sms.onboarding.draft.${orgId}`);
    }
    await storage.clearSession(orgId);
    useBranchStore.getState().reset();
    queryClient.clear();
    set({
      status: 'SESSION_EXPIRED',
      user: null,
      authError: message,
      requiresOnboarding: false,
      requiresProfileLinkVerification: false,
    });
  },

  applySession: async (payload, storage = secureStore, client = apiClient) => {
    await storage.setTokens({
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
    });

    const user = payload.user;
    const branchStore = useBranchStore.getState();

    if (!isSuperAdminUser(user)) {
      const org =
        user.organization ??
        (user.organizationId
          ? { id: user.organizationId, name: user.organizationName ?? 'Organization' }
          : null);
      branchStore.setAvailableOrganizations(org ? [org] : []);
      await branchStore.setSelectedOrganization(org, storage);
    } else if (!branchStore.selectedOrganization && user.organization) {
      await branchStore.setSelectedOrganization(user.organization, storage);
    }

    const requiresOnboarding = await resolveOwnerOnboardingRequirement(user, client);

    set({
      status: 'AUTHENTICATED',
      user,
      authError: null,
      requiresOnboarding,
      requiresProfileLinkVerification: Boolean(payload.requiresProfileLinkVerification),
    });
  },

  restoreSession: async (client = apiClient, storage = secureStore) => {
    if (activeRestorePromise) {
      return activeRestorePromise;
    }

    activeRestorePromise = (async () => {
      set({ status: 'INITIALIZING', authError: null });
      try {
        const [refreshToken, accessToken, savedOrgId] = await Promise.all([
          storage.getRefreshToken(),
          storage.getAccessToken(),
          storage.getActiveOrganizationId(),
        ]);

        if (!refreshToken && !accessToken) {
          useBranchStore.getState().reset();
          set({
            status: 'UNAUTHENTICATED',
            user: null,
            requiresOnboarding: false,
          });
          return;
        }

        if (refreshToken) {
          const session = await client.post<AuthSessionPayload>(API_ENDPOINTS.AUTH.REFRESH, {
            refreshToken,
          });
          await useAuthStore.getState().applySession(session, storage, client);

          const currentUser = useAuthStore.getState().user;
          const branchStore = useBranchStore.getState();

          if (isSuperAdminUser(currentUser) && savedOrgId && !branchStore.selectedOrganization) {
            await branchStore.setSelectedOrganization(
              { id: savedOrgId, name: 'Selected Organization' },
              storage,
            );
          }

          const effectiveOrgId =
            (isSuperAdminUser(currentUser) ? savedOrgId : currentUser?.organizationId) ??
            currentUser?.organizationId ??
            null;

          const savedBranchId = await storage.getActiveBranchId(effectiveOrgId);
          if (savedBranchId) {
            await branchStore.setSelectedBranch(
              { id: savedBranchId, name: 'Loading branch...' },
              effectiveOrgId,
              storage,
            );
          }
          return;
        }

        const profile = await client.get<AuthenticatedUser>(API_ENDPOINTS.AUTH.ME);
        const orgId = savedOrgId ?? profile.organizationId ?? null;
        const savedBranchId = await storage.getActiveBranchId(orgId);
        const branchStore = useBranchStore.getState();

        const orgObj =
          profile.organization ??
          (orgId ? { id: orgId, name: profile.organizationName ?? 'Organization' } : null);
        if (!isSuperAdminUser(profile)) {
          branchStore.setAvailableOrganizations(orgObj ? [orgObj] : []);
        }
        await branchStore.setSelectedOrganization(orgObj, storage);
        if (savedBranchId) {
          await branchStore.setSelectedBranch(
            { id: savedBranchId, name: 'Loading branch...' },
            orgId,
            storage,
          );
        }

        const requiresOnboarding = await resolveOwnerOnboardingRequirement(profile, client);

        set({
          status: 'AUTHENTICATED',
          user: profile,
          authError: null,
          requiresOnboarding,
        });
      } catch (err) {
        logger.warn('Session restoration failed', { err });
        await storage.clearSession();
        useBranchStore.getState().reset();
        clearTenantQueries(queryClient);
        set({
          status: 'SESSION_EXPIRED',
          user: null,
          requiresOnboarding: false,
          authError: err instanceof Error ? err.message : 'Session expired. Please sign in again.',
        });
      } finally {
        activeRestorePromise = null;
      }
    })();

    return activeRestorePromise;
  },

  logout: async (storage = secureStore) => {
    const orgId =
      useBranchStore.getState().selectedOrganization?.id ??
      useAuthStore.getState().user?.organizationId ??
      null;
    if (orgId) {
      kvStorage.remove(`sms.onboarding.draft.${orgId}`);
    }
    await storage.clearSession(orgId);
    useBranchStore.getState().reset();
    queryClient.clear();
    set({
      status: 'UNAUTHENTICATED',
      user: null,
      authError: null,
      requiresOnboarding: false,
      requiresProfileLinkVerification: false,
    });
  },
}));
