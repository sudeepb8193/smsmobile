import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { useAuthStore } from '@/store/authStore';
import type { UpdateOrganisationSetupPayload } from '../types';
import { onboardingApi } from './onboarding.api';

export interface UseOnboardingSetupQueryOptions {
  isSuperAdmin: boolean;
  organizationId: string | null;
  enabled?: boolean;
}

export function useOnboardingSetupQuery({
  isSuperAdmin,
  organizationId,
  enabled = true,
}: UseOnboardingSetupQueryOptions) {
  const canQuerySuperAdmin = isSuperAdmin && Boolean(organizationId);
  const canQueryOwner = !isSuperAdmin;

  return useQuery({
    queryKey: queryKeys.organisations.setup(isSuperAdmin ? organizationId : 'owner-self'),
    queryFn: () =>
      canQuerySuperAdmin && organizationId
        ? onboardingApi.getSuperAdminOrganisation(organizationId)
        : onboardingApi.getOwnerSetup(),
    enabled: enabled && (canQuerySuperAdmin || canQueryOwner),
    staleTime: 60 * 1000,
  });
}

export function useSlugAvailabilityQuery(params: {
  isSuperAdmin: boolean;
  organizationId: string | null;
  slug: string;
  currentServerSlug: string;
  enabled?: boolean;
}) {
  const cleanSlug = params.slug.trim().toLowerCase();
  const isChanged = cleanSlug.length > 0 && cleanSlug !== params.currentServerSlug.trim().toLowerCase();

  return useQuery({
    queryKey: queryKeys.organisations.slugAvailability(
      params.isSuperAdmin ? params.organizationId : 'owner-self',
      cleanSlug,
    ),
    queryFn: () =>
      params.isSuperAdmin && params.organizationId
        ? onboardingApi.checkSuperAdminSlugAvailability(params.organizationId, cleanSlug)
        : onboardingApi.checkOwnerSlugAvailability(cleanSlug),
    enabled:
      Boolean(params.enabled ?? true) &&
      isChanged &&
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug) &&
      (!params.isSuperAdmin || Boolean(params.organizationId)),
    staleTime: 30 * 1000,
  });
}

export function useSaveOnboardingSetupMutation(params: {
  isSuperAdmin: boolean;
  organizationId: string | null;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateOrganisationSetupPayload) =>
      params.isSuperAdmin && params.organizationId
        ? onboardingApi.updateSuperAdminSetup(params.organizationId, payload)
        : onboardingApi.updateOwnerSetup(payload),
    onSuccess: (response, variables) => {
      queryClient.setQueryData(
        queryKeys.organisations.setup(params.isSuperAdmin ? params.organizationId : 'owner-self'),
        response.organisation,
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.organisations.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });

      const completed =
        response.organisation.status === 'active' ||
        response.organisation.onboardingStep >= 5 ||
        variables.profile.onboardingStep >= 5;
      if (completed) {
        useAuthStore.getState().setRequiresOnboarding(false);
      }
    },
  });
}
