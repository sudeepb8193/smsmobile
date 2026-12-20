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
    BY_ID: (id: string) => `/branches/${id}`,
  },
  STORAGE: {
    UPLOAD: '/storage/upload',
    DELETE: '/storage',
    FILE: '/storage/file',
  },
} as const;
