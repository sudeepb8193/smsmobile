import { QueryClient } from '@tanstack/react-query';
import { isSmsApiError } from '@/lib/api/errors';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      gcTime: 5 * 60 * 1000,
      refetchOnReconnect: true,
      retry: (failureCount, error) => {
        if (isSmsApiError(error) && (error.isAuthError || error.isForbidden)) {
          return false;
        }
        return failureCount < 1;
      },
    },
  },
});

export function clearTenantQueries(client: QueryClient = queryClient): void {
  client.removeQueries({
    predicate: (query) => query.queryKey[0] !== 'auth',
  });
}
