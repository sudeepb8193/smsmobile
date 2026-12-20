import { create } from 'zustand';
import type { BranchSummary, OrganizationSummary } from '@/types';
import { STORAGE_KEYS } from '@/config';
import { clearTenantQueries, queryClient } from '@/lib/query/queryClient';
import { kvStorage } from '@/lib/storage/kv';
import { secureStore, type AuthSecureStorage } from '@/lib/storage/secureStore';

export interface BranchState {
  availableOrganizations: OrganizationSummary[];
  selectedOrganization: OrganizationSummary | null;
  availableBranches: BranchSummary[];
  selectedBranch: BranchSummary | null;
  setAvailableOrganizations: (orgs: OrganizationSummary[]) => void;
  setAvailableBranches: (branches: BranchSummary[]) => void;
  setSelectedOrganization: (
    org: OrganizationSummary | null,
    storage?: AuthSecureStorage,
  ) => Promise<void>;
  setSelectedBranch: (
    branch: BranchSummary | null,
    orgId?: string | null,
    storage?: AuthSecureStorage,
  ) => Promise<void>;
  reset: () => void;
}

export const useBranchStore = create<BranchState>((set, get) => ({
  availableOrganizations: [],
  selectedOrganization: null,
  availableBranches: [],
  selectedBranch: null,

  setAvailableOrganizations: (availableOrganizations) => set({ availableOrganizations }),
  setAvailableBranches: (availableBranches) => set({ availableBranches }),

  setSelectedOrganization: async (org, storage = secureStore) => {
    const prevOrgId = get().selectedOrganization?.id ?? null;
    const nextOrgId = org?.id ?? null;

    if (prevOrgId !== nextOrgId) {
      clearTenantQueries(queryClient);
      await storage.setActiveOrganizationId(nextOrgId);
      await storage.setActiveBranchId(null, prevOrgId);
      if (nextOrgId) {
        kvStorage.setString(STORAGE_KEYS.ORGANIZATION_ID, nextOrgId);
      } else {
        kvStorage.remove(STORAGE_KEYS.ORGANIZATION_ID);
      }
      if (prevOrgId) {
        kvStorage.remove(`${STORAGE_KEYS.BRANCH_ID}_${prevOrgId}`);
      }
      set({
        selectedOrganization: org,
        availableBranches: [],
        selectedBranch: null,
      });
    } else {
      set({ selectedOrganization: org });
    }
  },

  setSelectedBranch: async (branch, orgId, storage = secureStore) => {
    const prevBranchId = get().selectedBranch?.id ?? null;
    const resolvedOrgId = orgId ?? get().selectedOrganization?.id ?? null;
    await storage.setActiveBranchId(branch?.id ?? null, resolvedOrgId);

    if (branch?.id) {
      kvStorage.setString(STORAGE_KEYS.BRANCH_ID, branch.id);
      if (resolvedOrgId) {
        kvStorage.setString(`${STORAGE_KEYS.BRANCH_ID}_${resolvedOrgId}`, branch.id);
      }
    } else {
      kvStorage.remove(STORAGE_KEYS.BRANCH_ID);
      if (resolvedOrgId) {
        kvStorage.remove(`${STORAGE_KEYS.BRANCH_ID}_${resolvedOrgId}`);
      }
    }

    if (prevBranchId !== (branch?.id ?? null)) {
      void queryClient.invalidateQueries({
        predicate: (q) =>
          q.queryKey[0] !== 'auth' &&
          q.queryKey[0] !== 'branches' &&
          q.queryKey[0] !== 'organisations',
      });
    }

    set({ selectedBranch: branch });
  },

  reset: () =>
    set({
      availableOrganizations: [],
      selectedOrganization: null,
      availableBranches: [],
      selectedBranch: null,
    }),
}));
