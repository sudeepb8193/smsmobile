/**
 * Verified SMS NestJS backend endpoint paths (relative to /sms prefix).
 */
export const API_ENDPOINTS = {
  AUTH: {
    ORGANIZATIONS: '/auth/organizations',
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    ME: '/auth/me',
  },
  ORGANISATIONS: {
    SUPER_ADMIN_LIST: '/super-admin/organisations',
    SUPER_ADMIN_CREATE: '/super-admin/organisations',
    SUPER_ADMIN_BY_ID: (id: string) => `/super-admin/organisations/${id}`,
    SUPER_ADMIN_SETUP: (id: string) => `/super-admin/organisations/${id}/setup`,
    SUPER_ADMIN_STATUS: (id: string) => `/super-admin/organisations/${id}/status`,
    SUPER_ADMIN_SLUG_AVAILABILITY: (id: string) =>
      `/super-admin/organisations/${id}/slug-availability`,
    PLATFORM_MARKETPLACE: '/super-admin/platform-settings/marketplace',
    OWNER_SETUP: '/owner/organisation/setup',
    OWNER_SLUG_AVAILABILITY: '/owner/organisation/setup/slug-availability',
    OWNER_VERIFY_CONTACT_EMAIL: (contactId: string) =>
      `/owner/organisation/contacts/${contactId}/verify-email`,
    ADDRESS_SUGGESTIONS: '/address-autocomplete/suggestions',
    ADDRESS_DETAILS: '/address-autocomplete/details',
  },
  BRANCHES: {
    LIST: '/branches',
    CREATE: '/branches',
    BY_ID: (id: string) => `/branches/${id}`,
    CHECK_CODE: '/branches/check-code',
    BLOCKERS: (id: string) => `/branches/${id}/blockers`,
    COPY_SETTINGS: (id: string) => `/branches/${id}/copy-settings`,
  },
  USERS: {
    LIST: '/users',
    BY_ID: (id: string) => `/users/${id}`,
    INVITE: '/users/invite',
    RESEND_INVITE: (id: string) => `/users/${id}/resend-invite`,
    VERIFY_INVITE: '/users/verify-invite',
    ACCEPT_INVITE: '/users/accept-invite',
    UPDATE: (id: string) => `/users/${id}`,
    STATUS: (id: string) => `/users/${id}/status`,
    DELETE: (id: string) => `/users/${id}`,
    AVAILABLE_ROLES: '/users/available-roles',
    ROLES: (id: string) => `/users/${id}/roles`,
    SET_PRIMARY_ROLE: (userId: string, roleId: string) =>
      `/users/${userId}/roles/${roleId}/primary`,
    ROLE_REMOVAL_IMPACT: (userId: string, roleId: string) =>
      `/users/${userId}/roles/${roleId}/impact`,
    REMOVE_ROLE: (userId: string, roleId: string) => `/users/${userId}/roles/${roleId}`,
    BULK_ASSIGN_ROLE: '/users/bulk-assign-role',
    EFFECTIVE_PERMISSIONS: (id: string) => `/users/${id}/effective-permissions`,
  },
  ROLES: {
    LIST: '/api/roles',
    CREATE: '/api/roles',
    BY_ID: (id: string) => `/api/roles/${id}`,
    PERMISSIONS: (id: string) => `/api/roles/${id}/permissions`,
    AFFECTED_USERS: (id: string) => `/api/roles/${id}/affected-users`,
    META_BRANCHES: '/api/roles/meta/branches',
    SUPER_ADMIN_LIST: '/api/super-admin/roles',
    SUPER_ADMIN_CREATE: '/api/super-admin/roles',
    SUPER_ADMIN_BY_ID: (id: string) => `/api/super-admin/roles/${id}`,
    SUPER_ADMIN_PERMISSIONS: (id: string) => `/api/super-admin/roles/${id}/permissions`,
  },
  PERMISSIONS: {
    LIST: '/api/permissions',
    MATRIX_TEMPLATE: '/api/permissions/matrix-template',
    CREATE_MODULE: '/api/permissions/modules',
    UPDATE_MODULE: (moduleCode: string) => `/api/permissions/modules/${moduleCode}`,
    DELETE_MODULE: (moduleCode: string) => `/api/permissions/modules/${moduleCode}`,
  },
  STAFF_OVERRIDES: {
    LIST: (staffId: string) => `/api/staff/${encodeURIComponent(staffId)}/overrides`,
    CREATE: (staffId: string) => `/api/staff/${encodeURIComponent(staffId)}/overrides`,
    DELETE: (staffId: string, overrideId: string) =>
      `/api/staff/${encodeURIComponent(staffId)}/overrides/${overrideId}`,
    EFFECTIVE: (staffId: string) =>
      `/api/staff/${encodeURIComponent(staffId)}/effective-permissions`,
  },
  STORAGE: {
    UPLOAD: '/storage/upload',
    DELETE: '/storage',
    FILE: '/storage/file',
  },
} as const;
