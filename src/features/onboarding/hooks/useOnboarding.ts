import { useCallback, useEffect, useRef } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth, useBranch, useToast } from '@/hooks';
import { authApi } from '@/features/auth/api/auth.api';
import { normalizeApiError } from '@/lib/api/errors';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { useAuthStore } from '@/store/authStore';
import { onboardingApi } from '../api/onboarding.api';
import {
  useOnboardingSetupQuery,
  useSaveOnboardingSetupMutation,
} from '../api/onboarding.queries';
import { useOnboardingDraftStore } from '../store/onboardingDraftStore';
import {
  buildUpdateOrganisationSetupPayload,
  canPersistFullSetupToServer,
} from '../utils/payloadMapper';

export function useOnboarding() {
  const router = useRouter();
  const params = useLocalSearchParams<{ organizationId?: string; mode?: string }>();
  const { user, roleSlug, requiresOnboarding } = useAuth();
  const { selectedOrganization } = useBranch();
  const { showToast } = useToast();

  const isSuperAdmin = roleSlug === OFFICIAL_ROLE_SLUGS.SUPER_ADMIN;
  const targetOrganizationId = isSuperAdmin
    ? (params.organizationId ?? selectedOrganization?.id ?? user?.organizationId ?? null)
    : (user?.organizationId ?? selectedOrganization?.id ?? null);

  const setupQuery = useOnboardingSetupQuery({
    isSuperAdmin,
    organizationId: targetOrganizationId,
    enabled: Boolean(user),
  });

  const saveMutation = useSaveOnboardingSetupMutation({
    isSuperAdmin,
    organizationId: targetOrganizationId,
  });

  const submitLockRef = useRef(false);

  const draft = useOnboardingDraftStore((s) => s.draft);
  const hydratedOrgId = useOnboardingDraftStore((s) => s.hydratedOrgId);
  const hasUnsavedChanges = useOnboardingDraftStore((s) => s.hasUnsavedChanges);
  const lastSavedAt = useOnboardingDraftStore((s) => s.lastSavedAt);
  const hydrateFromServer = useOnboardingDraftStore((s) => s.hydrateFromServer);
  const markSavedToServer = useOnboardingDraftStore((s) => s.markSavedToServer);
  const clearDraft = useOnboardingDraftStore((s) => s.clearDraft);

  useEffect(() => {
    if (setupQuery.data) {
      hydrateFromServer(setupQuery.data);
    }
  }, [setupQuery.data, hydrateFromServer]);

  const isSetupReady = Boolean(hydratedOrgId && draft.organizationId);

  const saveDraftToServer = useCallback(
    async (stepNumber: number, options?: { silentLocalFallback?: boolean }): Promise<boolean> => {
      if (submitLockRef.current || saveMutation.isPending) {
        return false;
      }

      const currentDraft = useOnboardingDraftStore.getState().draft;
      if (!canPersistFullSetupToServer(currentDraft)) {
        if (!options?.silentLocalFallback) {
          showToast({
            variant: 'info',
            title: 'Draft Saved Locally',
            message:
              'Complete your registered business address in Step 3 before saving full setup to the server.',
          });
        }
        return false;
      }

      submitLockRef.current = true;
      try {
        const payload = buildUpdateOrganisationSetupPayload(currentDraft, stepNumber);
        const res = await saveMutation.mutateAsync(payload);
        markSavedToServer(res.organisation);
        if (!options?.silentLocalFallback) {
          showToast({
            variant: 'success',
            title: 'Progress Saved',
            message: 'Organization setup saved to server.',
          });
        }
        return true;
      } catch (err) {
        const normalized = normalizeApiError(err);
        showToast({
          variant: 'error',
          title: 'Could Not Save Setup',
          message: normalized.message,
        });
        throw err;
      } finally {
        submitLockRef.current = false;
      }
    },
    [markSavedToServer, saveMutation, showToast],
  );

  const completeOnboarding = useCallback(async () => {
    if (submitLockRef.current || saveMutation.isPending) {
      return;
    }

    const currentDraft = useOnboardingDraftStore.getState().draft;
    if (!canPersistFullSetupToServer(currentDraft)) {
      showToast({
        variant: 'error',
        title: 'Incomplete Setup',
        message: 'Complete Business Information (Step 1) and Registered Address (Step 3) first.',
      });
      return;
    }

    submitLockRef.current = true;
    try {
      // Persist onboardingStep=5 to mark all 5 mobile steps finished (Super Admin controls 'active' status separately).
      const payload = buildUpdateOrganisationSetupPayload(currentDraft, 5);
      const res = await saveMutation.mutateAsync(payload);
      markSavedToServer(res.organisation);
      clearDraft(res.organisation.id);

      useAuthStore.getState().setRequiresOnboarding(false);
      try {
        const freshUser = await authApi.getMe();
        useAuthStore.getState().setUser(freshUser);
      } catch {
        // Non-blocking: queryClient invalidation in useSaveOnboardingSetupMutation also triggers refresh.
      }

      showToast({
        variant: 'success',
        title: 'Setup Complete',
        message: 'Your salon organization setup has been saved.',
      });

      router.replace('/(staff)/(tabs)/home');
    } catch (err) {
      const normalized = normalizeApiError(err);
      showToast({
        variant: 'error',
        title: 'Submission Failed',
        message: normalized.message,
      });
      throw err;
    } finally {
      submitLockRef.current = false;
    }
  }, [clearDraft, markSavedToServer, router, saveMutation, showToast]);

  const sendContactVerificationEmail = useCallback(
    async (contactId: string) => {
      try {
        const result = await onboardingApi.sendOwnerContactVerification(contactId);
        showToast({
          variant: 'success',
          title: 'Verification Sent',
          message: result.message || 'Verification email sent to contact.',
        });
      } catch (err) {
        const normalized = normalizeApiError(err);
        showToast({
          variant: 'error',
          title: 'Verification Failed',
          message: normalized.message,
        });
      }
    },
    [showToast],
  );

  return {
    isSuperAdmin,
    targetOrganizationId,
    requiresOnboarding,
    isEditMode: params.mode === 'edit',
    serverOrganisation: setupQuery.data ?? null,
    isLoading: setupQuery.isLoading || (!setupQuery.isError && Boolean(user) && !isSetupReady && setupQuery.isFetching),
    isError: setupQuery.isError,
    loadError: setupQuery.error ? normalizeApiError(setupQuery.error).message : null,
    refetch: setupQuery.refetch,
    isSaving: saveMutation.isPending,
    saveError: saveMutation.error ? normalizeApiError(saveMutation.error).message : null,
    draft,
    hasUnsavedChanges,
    lastSavedAt,
    saveDraftToServer,
    completeOnboarding,
    sendContactVerificationEmail,
  };
}
