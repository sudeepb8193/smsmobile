import { create } from 'zustand';
import { kvStorage } from '@/lib/storage/kv';
import type {
  OnboardingDraft,
  OrganisationSetupAddress,
  OrganisationSetupBusinessHour,
  OrganisationSetupContact,
  OrganisationSetupProfile,
  OrganisationSetupRecord,
  OrganisationSetupSettings,
} from '../types';
import { createDefaultOnboardingDraft, mapOrganisationToDraft } from '../utils/payloadMapper';

const DRAFT_KEY_PREFIX = 'sms.onboarding.draft.';

interface StoredDraftEnvelope {
  updatedAt: number;
  draft: OnboardingDraft;
}

function getDraftStorageKey(orgId: string): string {
  return `${DRAFT_KEY_PREFIX}${orgId}`;
}

function readStoredDraft(orgId: string): OnboardingDraft | null {
  const raw = kvStorage.getString(getDraftStorageKey(orgId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredDraftEnvelope;
    if (parsed?.draft?.organizationId === orgId) {
      return parsed.draft;
    }
    return null;
  } catch {
    return null;
  }
}

function persistDraftLocally(draft: OnboardingDraft): void {
  if (!draft.organizationId) return;
  const envelope: StoredDraftEnvelope = {
    updatedAt: Date.now(),
    draft,
  };
  kvStorage.setString(getDraftStorageKey(draft.organizationId), JSON.stringify(envelope));
}

export interface OnboardingDraftState {
  draft: OnboardingDraft;
  hydratedOrgId: string | null;
  hasUnsavedChanges: boolean;
  lastSavedAt: string | null;
  hydrateFromServer: (org: OrganisationSetupRecord) => void;
  updateProfile: (patch: Partial<OrganisationSetupProfile>) => void;
  updateContacts: (contacts: OrganisationSetupContact[]) => void;
  updateAddresses: (addresses: OrganisationSetupAddress[]) => void;
  updateSettings: (patch: Partial<OrganisationSetupSettings>) => void;
  updateBusinessHours: (hours: OrganisationSetupBusinessHour[]) => void;
  markSavedToServer: (org: OrganisationSetupRecord) => void;
  clearDraft: (orgId?: string | null) => void;
}

export const useOnboardingDraftStore = create<OnboardingDraftState>((set, get) => ({
  draft: createDefaultOnboardingDraft(null),
  hydratedOrgId: null,
  hasUnsavedChanges: false,
  lastSavedAt: null,

  hydrateFromServer: (org) => {
    const { hydratedOrgId, hasUnsavedChanges } = get();
    if (hydratedOrgId === org.id && hasUnsavedChanges) {
      return;
    }

    const serverDraft = mapOrganisationToDraft(org);
    const localDraft = readStoredDraft(org.id);

    if (localDraft) {
      // Restore backgrounded draft values while keeping authoritative server metadata intact.
      const merged: OnboardingDraft = {
        ...serverDraft,
        profile: {
          ...localDraft.profile,
          status: serverDraft.profile.status,
          onboardingStep: serverDraft.profile.onboardingStep,
        },
        contacts: localDraft.contacts.length ? localDraft.contacts : serverDraft.contacts,
        addresses: localDraft.addresses.length === 2 ? localDraft.addresses : serverDraft.addresses,
        settings: localDraft.settings ?? serverDraft.settings,
        businessHours:
          localDraft.businessHours.length === 7
            ? localDraft.businessHours
            : serverDraft.businessHours,
      };
      set({
        draft: merged,
        hydratedOrgId: org.id,
        hasUnsavedChanges: true,
      });
      return;
    }

    set({
      draft: serverDraft,
      hydratedOrgId: org.id,
      hasUnsavedChanges: false,
    });
  },

  updateProfile: (patch) =>
    set((state) => {
      const next: OnboardingDraft = {
        ...state.draft,
        profile: { ...state.draft.profile, ...patch },
      };
      persistDraftLocally(next);
      return { draft: next, hasUnsavedChanges: true };
    }),

  updateContacts: (contacts) =>
    set((state) => {
      const next: OnboardingDraft = {
        ...state.draft,
        contacts,
      };
      persistDraftLocally(next);
      return { draft: next, hasUnsavedChanges: true };
    }),

  updateAddresses: (addresses) =>
    set((state) => {
      const next: OnboardingDraft = {
        ...state.draft,
        addresses,
      };
      persistDraftLocally(next);
      return { draft: next, hasUnsavedChanges: true };
    }),

  updateSettings: (patch) =>
    set((state) => {
      const next: OnboardingDraft = {
        ...state.draft,
        settings: { ...state.draft.settings, ...patch },
      };
      persistDraftLocally(next);
      return { draft: next, hasUnsavedChanges: true };
    }),

  updateBusinessHours: (businessHours) =>
    set((state) => {
      const next: OnboardingDraft = {
        ...state.draft,
        businessHours,
      };
      persistDraftLocally(next);
      return { draft: next, hasUnsavedChanges: true };
    }),

  markSavedToServer: (org) => {
    kvStorage.remove(getDraftStorageKey(org.id));
    set({
      draft: mapOrganisationToDraft(org),
      hydratedOrgId: org.id,
      hasUnsavedChanges: false,
      lastSavedAt: new Date().toISOString(),
    });
  },

  clearDraft: (orgId) => {
    const targetOrgId = orgId ?? get().draft.organizationId ?? get().hydratedOrgId;
    if (targetOrgId) {
      kvStorage.remove(getDraftStorageKey(targetOrgId));
    }
    set({
      draft: createDefaultOnboardingDraft(null),
      hydratedOrgId: null,
      hasUnsavedChanges: false,
      lastSavedAt: null,
    });
  },
}));
