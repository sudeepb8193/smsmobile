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
  resources: {
    all: ['resources'] as const,
    overview: (orgId?: string | null, branchId?: string | null) =>
      [
        ...queryKeys.resources.all,
        'overview',
        orgId ?? 'default',
        branchId ?? 'all',
      ] as const,
    availability: (
      orgId?: string | null,
      branchId?: string | null,
      params?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.resources.all,
        'availability',
        orgId ?? 'default',
        branchId ?? 'all',
        params ?? {},
      ] as const,
    types: (orgId?: string | null, params?: Record<string, unknown>) =>
      [
        ...queryKeys.resources.all,
        'types',
        orgId ?? 'default',
        params ?? {},
      ] as const,
    typeDetail: (orgId?: string | null, id?: string | null) =>
      [
        ...queryKeys.resources.all,
        'typeDetail',
        orgId ?? 'default',
        id ?? 'none',
      ] as const,
    lists: () => [...queryKeys.resources.all, 'list'] as const,
    list: (
      orgId?: string | null,
      branchId?: string | null,
      params?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.resources.lists(),
        orgId ?? 'default',
        branchId ?? 'all',
        params ?? {},
      ] as const,
    detail: (orgId?: string | null, id?: string | null) =>
      [
        ...queryKeys.resources.all,
        'detail',
        orgId ?? 'default',
        id ?? 'none',
      ] as const,
    blocks: (
      orgId?: string | null,
      branchId?: string | null,
      params?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.resources.all,
        'blocks',
        orgId ?? 'default',
        branchId ?? 'all',
        params ?? {},
      ] as const,
    maintenance: (
      orgId?: string | null,
      branchId?: string | null,
      params?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.resources.all,
        'maintenance',
        orgId ?? 'default',
        branchId ?? 'all',
        params ?? {},
      ] as const,
    resourceMaintenance: (
      orgId?: string | null,
      resourceId?: string | null,
      params?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.resources.all,
        'resourceMaintenance',
        orgId ?? 'default',
        resourceId ?? 'none',
        params ?? {},
      ] as const,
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
  customers: {
    all: ['customers'] as const,
    lists: (orgId?: string | null) =>
      [...queryKeys.customers.all, 'list', orgId ?? 'default'] as const,
    list: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.customers.lists(orgId), params ?? {}] as const,
    detail: (orgId?: string | null, id?: string) =>
      [...queryKeys.customers.all, 'detail', orgId ?? 'default', id ?? ''] as const,
    duplicateCheck: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.customers.all, 'duplicateCheck', orgId ?? 'default', params ?? {}] as const,
    tagSuggestions: (orgId?: string | null, q?: string) =>
      [...queryKeys.customers.all, 'tagSuggestions', orgId ?? 'default', q ?? ''] as const,
    notes: (orgId?: string | null, id?: string, params?: Record<string, unknown>) =>
      [...queryKeys.customers.all, 'notes', orgId ?? 'default', id ?? '', params ?? {}] as const,
    mergePreview: (orgId?: string | null, survivingId?: string, mergedId?: string) =>
      [
        ...queryKeys.customers.all,
        'mergePreview',
        orgId ?? 'default',
        survivingId ?? '',
        mergedId ?? '',
      ] as const,
    timeline: (orgId?: string | null, id?: string, params?: Record<string, unknown>) =>
      [...queryKeys.customers.all, 'timeline', orgId ?? 'default', id ?? '', params ?? {}] as const,
    favorites: (orgId?: string | null, id?: string) =>
      [...queryKeys.customers.all, 'favorites', orgId ?? 'default', id ?? ''] as const,
    favoriteTargets: (orgId?: string | null) =>
      [...queryKeys.customers.all, 'favoriteTargets', orgId ?? 'default'] as const,
    metrics: (orgId?: string | null, id?: string) =>
      [...queryKeys.customers.all, 'metrics', orgId ?? 'default', id ?? ''] as const,
    segments: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.customers.all, 'segments', orgId ?? 'default', params ?? {}] as const,
    segmentDetail: (orgId?: string | null, segmentId?: string) =>
      [...queryKeys.customers.all, 'segmentDetail', orgId ?? 'default', segmentId ?? ''] as const,
    segmentMembers: (
      orgId?: string | null,
      segmentId?: string,
      params?: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.customers.all,
        'segmentMembers',
        orgId ?? 'default',
        segmentId ?? '',
        params ?? {},
      ] as const,
    quarantineRefunds: (orgId?: string | null, params?: Record<string, unknown>) =>
      [
        ...queryKeys.customers.all,
        'quarantineRefunds',
        orgId ?? 'default',
        params ?? {},
      ] as const,
    portalProfile: () => ['customers', 'portalProfile'] as const,
    portalTimeline: (orgId?: string | null, params?: Record<string, unknown>) =>
      ['customers', 'portalTimeline', orgId ?? 'default', params ?? {}] as const,
    portalFavorites: (orgId?: string | null) =>
      ['customers', 'portalFavorites', orgId ?? 'default'] as const,
    portalFavoriteTargets: (orgId?: string | null) =>
      ['customers', 'portalFavoriteTargets', orgId ?? 'default'] as const,
    portalSummary: (orgId?: string | null) =>
      ['customers', 'portalSummary', orgId ?? 'default'] as const,
  },
  leads: {
    all: ['leads'] as const,
    dashboard: (orgId?: string | null, branchId?: string | null) =>
      [...queryKeys.leads.all, 'dashboard', orgId ?? 'default', branchId ?? 'all'] as const,
    list: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.leads.all, 'list', orgId ?? 'default', params ?? {}] as const,
    kanban: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.leads.all, 'kanban', orgId ?? 'default', params ?? {}] as const,
    myLeads: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.leads.all, 'myLeads', orgId ?? 'default', params ?? {}] as const,
    dueFollowUps: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.leads.all, 'dueFollowUps', orgId ?? 'default', params ?? {}] as const,
    detail: (orgId?: string | null, id?: string) =>
      [...queryKeys.leads.all, 'detail', orgId ?? 'default', id ?? ''] as const,
    conversionPreview: (orgId?: string | null, id?: string) =>
      [...queryKeys.leads.all, 'conversionPreview', orgId ?? 'default', id ?? ''] as const,
    customerMatch: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.leads.all, 'customerMatch', orgId ?? 'default', params ?? {}] as const,
    settings: (orgId?: string | null) =>
      [...queryKeys.leads.all, 'settings', orgId ?? 'default'] as const,
    lookups: (orgId?: string | null, branchId?: string | null) =>
      [...queryKeys.leads.all, 'lookups', orgId ?? 'default', branchId ?? 'all'] as const,
  },
  appointments: {
    all: ['appointments'] as const,
    list: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.appointments.all, 'list', orgId ?? 'default', params ?? {}] as const,
    my: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.appointments.all, 'my', orgId ?? 'default', params ?? {}] as const,
    summary: (orgId?: string | null, branchId?: string | null) =>
      [...queryKeys.appointments.all, 'summary', orgId ?? 'default', branchId ?? 'all'] as const,
    detail: (orgId?: string | null, id?: string | null) =>
      [...queryKeys.appointments.all, 'detail', orgId ?? 'default', id ?? ''] as const,
    policies: (orgId?: string | null, branchId?: string | null) =>
      [...queryKeys.appointments.all, 'policies', orgId ?? 'default', branchId ?? 'org'] as const,
    contextCustomers: (orgId?: string | null, search?: string) =>
      [...queryKeys.appointments.all, 'customers', orgId ?? 'default', search ?? ''] as const,
    contextServices: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.appointments.all, 'services', orgId ?? 'default', params ?? {}] as const,
    contextStaff: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.appointments.all, 'staff', orgId ?? 'default', params ?? {}] as const,
    contextAddons: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.appointments.all, 'addons', orgId ?? 'default', params ?? {}] as const,
    contextResources: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.appointments.all, 'resources', orgId ?? 'default', params ?? {}] as const,
    wizardSlots: (orgId?: string | null, payload?: Record<string, unknown>) =>
      [...queryKeys.appointments.all, 'wizardSlots', orgId ?? 'default', payload ?? {}] as const,
    rescheduleSlots: (orgId?: string | null, apptId?: string | null, date?: string, anyStaff?: boolean, isPortal?: boolean) =>
      [
        ...queryKeys.appointments.all,
        'rescheduleSlots',
        orgId ?? 'default',
        apptId ?? '',
        date ?? '',
        Boolean(anyStaff),
        Boolean(isPortal),
      ] as const,
    portalList: (orgId?: string | null, params?: Record<string, unknown>) =>
      [...queryKeys.appointments.all, 'portalList', orgId ?? 'default', params ?? {}] as const,
    portalDetail: (orgId?: string | null, id?: string | null) =>
      [...queryKeys.appointments.all, 'portalDetail', orgId ?? 'default', id ?? ''] as const,
    portalBranches: (orgId?: string | null) =>
      [...queryKeys.appointments.all, 'portalBranches', orgId ?? 'default'] as const,
    lookups: (orgId?: string | null, branchId?: string | null) =>
      [...queryKeys.appointments.all, 'lookups', orgId ?? 'default', branchId ?? 'all'] as const,
  },
} as const;
