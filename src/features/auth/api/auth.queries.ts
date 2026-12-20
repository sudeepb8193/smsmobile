import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { authApi } from './auth.api';

export function usePublicOrganizationsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.auth.publicOrganizations(),
    queryFn: () => authApi.listPublicOrganizations(),
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCurrentProfileQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: () => authApi.getMe(),
    enabled,
    staleTime: 60 * 1000,
  });
}
