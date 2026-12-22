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
  staff: {
    all: ['staff'] as const,
    list: (orgId?: string | null, filters?: Record<string, unknown>) =>
      [...queryKeys.staff.all, 'list', orgId ?? 'default', filters ?? {}] as const,
    detail: (orgId?: string | null, staffId?: string | null) =>
      [...queryKeys.staff.all, 'detail', orgId ?? 'default', staffId ?? 'none'] as const,
    me: (orgId?: string | null) =>
      [...queryKeys.staff.all, 'me', orgId ?? 'default'] as const,
  },
  staffDesignation: {
    all: ['staffDesignation'] as const,
    tab: (
      tab: string,
      staffId: string,
      orgId?: string | null,
      extra?: Record<string, unknown>,
    ) =>
      extra
        ? ([...queryKeys.staffDesignation.all, tab, staffId, orgId ?? 'default', extra] as const)
        : ([...queryKeys.staffDesignation.all, tab, staffId, orgId ?? 'default'] as const),
  },
  staffScheduling: {
    all: ['staffScheduling'] as const,
    tab: (
      tab: string,
      orgId?: string | null,
      branchId?: string | null,
      extra?: Record<string, unknown>,
    ) =>
      extra
        ? ([
            ...queryKeys.staffScheduling.all,
            tab,
            orgId ?? 'default',
            branchId ?? 'all',
            extra,
          ] as const)
        : ([
            ...queryKeys.staffScheduling.all,
            tab,
            orgId ?? 'default',
            branchId ?? 'all',
          ] as const),
    staffSchedule: (staffId: string, orgId?: string | null, date?: string) =>
      [
        ...queryKeys.staffScheduling.all,
        'staffSchedule',
        staffId,
        orgId ?? 'default',
        date ?? 'current',
      ] as const,
  },
  staffAttendance: {
    all: ['staffAttendance'] as const,
    tab: (
      tab: string,
      orgId?: string | null,
      branchId?: string | null,
      extra?: Record<string, unknown>,
    ) =>
      extra
        ? ([
            ...queryKeys.staffAttendance.all,
            tab,
            orgId ?? 'default',
            branchId ?? 'all',
            extra,
          ] as const)
        : ([
            ...queryKeys.staffAttendance.all,
            tab,
            orgId ?? 'default',
            branchId ?? 'all',
          ] as const),
  },
  staffLeave: {
    all: ['staffLeave'] as const,
    types: (orgId?: string | null, extra?: Record<string, unknown>) =>
      [...queryKeys.staffLeave.all, 'types', orgId ?? 'default', extra ?? {}] as const,
    balances: (
      orgId?: string | null,
      branchId?: string | null,
      extra?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.staffLeave.all,
        'balances',
        orgId ?? 'default',
        branchId ?? 'all',
        extra ?? {},
      ] as const,
    myBalances: (orgId?: string | null, extra?: Record<string, unknown>) =>
      [
        ...queryKeys.staffLeave.all,
        'myBalances',
        orgId ?? 'default',
        extra ?? {},
      ] as const,
    transactions: (orgId?: string | null, extra?: Record<string, unknown>) =>
      [
        ...queryKeys.staffLeave.all,
        'transactions',
        orgId ?? 'default',
        extra ?? {},
      ] as const,
    requests: (
      orgId?: string | null,
      branchId?: string | null,
      extra?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.staffLeave.all,
        'requests',
        orgId ?? 'default',
        branchId ?? 'all',
        extra ?? {},
      ] as const,
    myRequests: (orgId?: string | null, extra?: Record<string, unknown>) =>
      [
        ...queryKeys.staffLeave.all,
        'myRequests',
        orgId ?? 'default',
        extra ?? {},
      ] as const,
    approvals: (
      orgId?: string | null,
      branchId?: string | null,
      extra?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.staffLeave.all,
        'approvals',
        orgId ?? 'default',
        branchId ?? 'all',
        extra ?? {},
      ] as const,
    calendar: (
      orgId?: string | null,
      branchId?: string | null,
      extra?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.staffLeave.all,
        'calendar',
        orgId ?? 'default',
        branchId ?? 'all',
        extra ?? {},
      ] as const,
    blackout: (
      orgId?: string | null,
      branchId?: string | null,
      extra?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.staffLeave.all,
        'blackout',
        orgId ?? 'default',
        branchId ?? 'all',
        extra ?? {},
      ] as const,
    reports: (
      orgId?: string | null,
      branchId?: string | null,
      extra?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.staffLeave.all,
        'reports',
        orgId ?? 'default',
        branchId ?? 'all',
        extra ?? {},
      ] as const,
  },
  serviceCategories: {
    all: ['serviceCategories'] as const,
    tree: (
      orgId?: string | null,
      branchId?: string | null,
      extra?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.serviceCategories.all,
        'tree',
        orgId ?? 'default',
        branchId ?? 'all',
        extra ?? {},
      ] as const,
    detail: (orgId?: string | null, id?: string | null) =>
      [...queryKeys.serviceCategories.all, 'detail', orgId ?? 'default', id ?? 'none'] as const,
    branchSettings: (
      orgId?: string | null,
      categoryId?: string | null,
      branchId?: string | null,
    ) =>
      [
        ...queryKeys.serviceCategories.all,
        'branchSettings',
        orgId ?? 'default',
        categoryId ?? 'none',
        branchId ?? 'none',
      ] as const,
  },
  services: {
    all: ['services'] as const,
    lists: () => [...queryKeys.services.all, 'list'] as const,
    list: (
      orgId?: string | null,
      branchId?: string | null,
      params?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.services.lists(),
        orgId ?? 'default',
        branchId ?? 'all',
        params ?? {},
      ] as const,
    details: () => [...queryKeys.services.all, 'detail'] as const,
    detail: (
      id: string,
      orgId?: string | null,
      branchId?: string | null,
    ) =>
      [
        ...queryKeys.services.details(),
        id,
        orgId ?? 'default',
        branchId ?? 'all',
      ] as const,
    pricing: (id: string, orgId?: string | null) =>
      [...queryKeys.services.detail(id, orgId), 'pricing'] as const,
    availability: (id: string, orgId?: string | null) =>
      [...queryKeys.services.detail(id, orgId), 'availability'] as const,
    commission: (id: string, orgId?: string | null) =>
      [...queryKeys.services.detail(id, orgId), 'commission'] as const,
    products: (id: string, orgId?: string | null) =>
      [...queryKeys.services.detail(id, orgId), 'products'] as const,
    resources: (id: string, orgId?: string | null) =>
      [...queryKeys.services.detail(id, orgId), 'resources'] as const,
  },
  resourceTypes: {
    all: ['resourceTypes'] as const,
    list: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.resourceTypes.all, orgId ?? 'default', params ?? {}] as const,
  },
  servicePackages: {
    all: ['servicePackages'] as const,
    lists: () => [...queryKeys.servicePackages.all, 'list'] as const,
    list: (params?: Record<string, unknown>) =>
      [...queryKeys.servicePackages.lists(), params ?? {}] as const,
    detail: (id: string) =>
      [...queryKeys.servicePackages.all, 'detail', id] as const,
    composition: (id: string) =>
      [...queryKeys.servicePackages.all, 'composition', id] as const,
    branchAvailability: (id: string) =>
      [...queryKeys.servicePackages.all, 'branchAvailability', id] as const,
    purchases: (params?: Record<string, unknown>) =>
      [...queryKeys.servicePackages.all, 'purchases', params ?? {}] as const,
    purchaseDetail: (purchaseId: string) =>
      [...queryKeys.servicePackages.all, 'purchaseDetail', purchaseId] as const,
    customerPurchases: (
      customerId: string,
      params?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.servicePackages.all,
        'customerPurchases',
        customerId,
        params ?? {},
      ] as const,
    expiring: (params?: Record<string, unknown>) =>
      [...queryKeys.servicePackages.all, 'expiring', params ?? {}] as const,
    analytics: (params?: Record<string, unknown>) =>
      [...queryKeys.servicePackages.all, 'analytics', params ?? {}] as const,
    portalMy: (params?: Record<string, unknown>) =>
      ['customerPortalPackages', 'my', params ?? {}] as const,
    portalDetail: (purchaseId: string) =>
      ['customerPortalPackages', 'detail', purchaseId] as const,
  },
  addons: {
    all: ['addons'] as const,
    lists: () => [...queryKeys.addons.all, 'list'] as const,
    list: (params?: Record<string, unknown>) =>
      [...queryKeys.addons.lists(), params ?? {}] as const,
    details: () => [...queryKeys.addons.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.addons.details(), id] as const,
    services: (id: string) => [...queryKeys.addons.all, 'services', id] as const,
    branchAvailability: (id: string) =>
      [...queryKeys.addons.all, 'branchAvailability', id] as const,
    stockStatus: (id: string) =>
      [...queryKeys.addons.all, 'stockStatus', id] as const,
    commission: (id: string) =>
      [...queryKeys.addons.all, 'commission', id] as const,
    productSearch: (search: string) =>
      [...queryKeys.addons.all, 'productSearch', search] as const,
    serviceSearch: (search: string) =>
      [...queryKeys.addons.all, 'serviceSearch', search] as const,
  },
} as const;
