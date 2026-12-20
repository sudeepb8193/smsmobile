export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    me: () => [...queryKeys.auth.all, 'me'] as const,
    publicOrganizations: () => [...queryKeys.auth.all, 'publicOrganizations'] as const,
  },
  organisations: {
    all: ['organisations'] as const,
    list: (params?: Record<string, unknown>) =>
      [...queryKeys.organisations.all, 'list', params ?? {}] as const,
    infiniteList: (params?: Record<string, unknown>) =>
      [...queryKeys.organisations.all, 'infinite', params ?? {}] as const,
    detail: (orgId: string) =>
      [...queryKeys.organisations.all, 'detail', orgId] as const,
    marketplace: () =>
      [...queryKeys.organisations.all, 'marketplace'] as const,
    setup: (orgId?: string | null) =>
      [...queryKeys.organisations.all, 'setup', orgId ?? 'owner-self'] as const,
    slugAvailability: (orgId?: string | null, slug?: string) =>
      [...queryKeys.organisations.all, 'slug', orgId ?? 'owner-self', slug ?? ''] as const,
    addressSuggestions: (country: string, input: string) =>
      [...queryKeys.organisations.all, 'addressSuggestions', country, input] as const,
  },
  branches: {
    all: ['branches'] as const,
    list: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.branches.all, 'list', orgId ?? 'no-org', params ?? {}] as const,
    detail: (orgId: string | null, branchId: string) =>
      [...queryKeys.branches.all, 'detail', orgId ?? 'no-org', branchId] as const,
  },
} as const;
