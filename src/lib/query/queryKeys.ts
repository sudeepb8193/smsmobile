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
    infiniteList: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.branches.all, 'infinite', orgId ?? 'no-org', params ?? {}] as const,
    detail: (orgId: string | null, branchId: string) =>
      [...queryKeys.branches.all, 'detail', orgId ?? 'no-org', branchId] as const,
    blockers: (branchId: string) =>
      [...queryKeys.branches.all, 'blockers', branchId] as const,
  },
  roles: {
    all: ['roles'] as const,
    list: (filters?: Record<string, unknown>) =>
      [...queryKeys.roles.all, 'list', filters ?? {}] as const,
    detail: (roleId: string) => [...queryKeys.roles.all, 'detail', roleId] as const,
    permissions: (roleId: string) =>
      [...queryKeys.roles.all, 'permissions', roleId] as const,
    affectedUsers: (roleId: string) =>
      [...queryKeys.roles.all, 'affected-users', roleId] as const,
    metaBranches: (organizationId?: string | null) =>
      [...queryKeys.roles.all, 'meta-branches', organizationId ?? 'all'] as const,
  },
  permissions: {
    all: ['permissions'] as const,
    catalog: (filters?: Record<string, unknown>) =>
      [...queryKeys.permissions.all, 'catalog', filters ?? {}] as const,
    matrixTemplate: () => [...queryKeys.permissions.all, 'matrix-template'] as const,
  },
  staffOverrides: {
    all: ['staffOverrides'] as const,
    list: (staffId: string) => [...queryKeys.staffOverrides.all, 'list', staffId] as const,
    effective: (staffId: string) =>
      [...queryKeys.staffOverrides.all, 'effective', staffId] as const,
  },
  users: {
    all: ['users'] as const,
    list: (orgId?: string | null, filters?: Record<string, unknown>) =>
      [...queryKeys.users.all, 'list', orgId ?? 'default', filters ?? {}] as const,
    detail: (orgId?: string | null, userId?: string | null) =>
      [...queryKeys.users.all, 'detail', orgId ?? 'default', userId ?? 'none'] as const,
    rolesDetail: (orgId?: string | null, userId?: string | null) =>
      [...queryKeys.users.all, 'rolesDetail', orgId ?? 'default', userId ?? 'none'] as const,
    availableRoles: (orgId?: string | null) =>
      [...queryKeys.users.all, 'availableRoles', orgId ?? 'default'] as const,
    removalImpact: (userId: string, roleId: string) =>
      [...queryKeys.users.all, 'removalImpact', userId, roleId] as const,
  },
} as const;
