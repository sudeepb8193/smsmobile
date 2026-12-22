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
  STAFF: {
    LIST: '/staff',
    CREATE: '/staff',
    SUGGEST_CODE: '/staff/suggest-code',
    ME: '/staff/me',
    BY_ID: (staffId: string) => `/staff/${encodeURIComponent(staffId)}`,
    UPDATE: (staffId: string) => `/staff/${encodeURIComponent(staffId)}`,
    STATUS: (staffId: string) => `/staff/${encodeURIComponent(staffId)}/status`,
    LINK_USER: (staffId: string) => `/staff/${encodeURIComponent(staffId)}/link-user`,
    UNLINK_USER: (staffId: string) => `/staff/${encodeURIComponent(staffId)}/unlink-user`,
    DELETE: (staffId: string) => `/staff/${encodeURIComponent(staffId)}`,
    CONTACTS: (staffId: string) => `/staff/${encodeURIComponent(staffId)}/contacts`,
    REVEAL_NATIONAL_ID: (staffId: string) =>
      `/staff/${encodeURIComponent(staffId)}/contacts/reveal-national-id`,
    EMERGENCY_CONTACTS: (staffId: string) =>
      `/staff/${encodeURIComponent(staffId)}/emergency-contacts`,
    EMERGENCY_CONTACT_BY_ID: (staffId: string, contactId: string) =>
      `/staff/${encodeURIComponent(staffId)}/emergency-contacts/${encodeURIComponent(contactId)}`,
    EMPLOYMENT_HISTORY: (staffId: string) =>
      `/staff/${encodeURIComponent(staffId)}/employment-history`,
    QUALIFICATIONS: (staffId: string) =>
      `/staff/${encodeURIComponent(staffId)}/qualifications`,
    QUALIFICATION_BY_ID: (staffId: string, qualificationId: string) =>
      `/staff/${encodeURIComponent(staffId)}/qualifications/${encodeURIComponent(qualificationId)}`,
    DOCUMENTS: (staffId: string) => `/staff/${encodeURIComponent(staffId)}/documents`,
    DOCUMENT_BY_ID: (staffId: string, documentId: string) =>
      `/staff/${encodeURIComponent(staffId)}/documents/${encodeURIComponent(documentId)}`,
    BRANCH_ASSIGNMENTS: (staffId: string) =>
      `/staff/${encodeURIComponent(staffId)}/branch-assignments`,
    END_BRANCH_ASSIGNMENT: (staffId: string, assignmentId: string) =>
      `/staff/${encodeURIComponent(staffId)}/branch-assignments/${encodeURIComponent(assignmentId)}/end`,
    TRANSFER_HOME_BRANCH: (staffId: string) =>
      `/staff/${encodeURIComponent(staffId)}/branch-assignments/transfer-home`,
  },
  STAFF_DESIGNATION: {
    DESIGNATIONS: (staffId: string) => `/staff/${encodeURIComponent(staffId)}/designations`,
    DESIGNATION_BY_ID: (staffId: string, designationId: string) =>
      `/staff/${encodeURIComponent(staffId)}/designations/${encodeURIComponent(designationId)}`,
    SET_PRIMARY_DESIGNATION: (staffId: string, designationId: string) =>
      `/staff/${encodeURIComponent(staffId)}/designations/${encodeURIComponent(designationId)}/set-primary`,
    SKILLS: (staffId: string) => `/staff/${encodeURIComponent(staffId)}/skills`,
    SKILL_BY_ID: (staffId: string, skillId: string) =>
      `/staff/${encodeURIComponent(staffId)}/skills/${encodeURIComponent(skillId)}`,
    VERIFY_SKILL: (staffId: string, skillId: string) =>
      `/staff/${encodeURIComponent(staffId)}/skills/${encodeURIComponent(skillId)}/verify`,
    REJECT_SKILL: (staffId: string, skillId: string) =>
      `/staff/${encodeURIComponent(staffId)}/skills/${encodeURIComponent(skillId)}/reject`,
    SERVICES: (staffId: string) => `/staff/${encodeURIComponent(staffId)}/services`,
    AVAILABLE_SERVICES: (staffId: string) =>
      `/staff/${encodeURIComponent(staffId)}/available-services`,
    BULK_ASSIGN_SERVICES: (staffId: string) =>
      `/staff/${encodeURIComponent(staffId)}/services/bulk`,
    SERVICE_BY_ID: (staffId: string, assignmentId: string) =>
      `/staff/${encodeURIComponent(staffId)}/services/${encodeURIComponent(assignmentId)}`,
    BRANCH_AVAILABILITY: (staffId: string) =>
      `/staff/${encodeURIComponent(staffId)}/branch-availability`,
    BRANCH_OVERRIDES: (staffId: string, staffServiceId: string) =>
      `/staff/${encodeURIComponent(staffId)}/services/${encodeURIComponent(staffServiceId)}/branch-overrides`,
    BRANCH_OVERRIDE_BY_BRANCH: (
      staffId: string,
      staffServiceId: string,
      branchId: string,
    ) =>
      `/staff/${encodeURIComponent(staffId)}/services/${encodeURIComponent(staffServiceId)}/branch-overrides/${encodeURIComponent(branchId)}`,
    COMMISSION: (staffId: string) => `/staff/${encodeURIComponent(staffId)}/commission`,
    COMMISSION_ELIGIBILITY: (staffId: string) =>
      `/staff/${encodeURIComponent(staffId)}/commission/eligibility`,
    COMMISSION_OVERRIDES: (staffId: string) =>
      `/staff/${encodeURIComponent(staffId)}/commission/overrides`,
    COMMISSION_OVERRIDE_BY_ID: (staffId: string, overrideId: string) =>
      `/staff/${encodeURIComponent(staffId)}/commission/overrides/${encodeURIComponent(overrideId)}`,
  },
  STAFF_SCHEDULING: {
    OVERVIEW: '/scheduling/overview',
    STAFF_AVAILABILITY: (staffId: string) =>
      `/scheduling/availability/staff/${encodeURIComponent(staffId)}`,
    BRANCH_AVAILABILITY: (branchId: string) =>
      `/scheduling/availability/branch/${encodeURIComponent(branchId)}`,
    TEMPLATES: '/scheduling/templates',
    TEMPLATE_BY_ID: (id: string) => `/scheduling/templates/${encodeURIComponent(id)}`,
    RETIRE_TEMPLATE: (id: string) =>
      `/scheduling/templates/${encodeURIComponent(id)}/retire`,
    REACTIVATE_TEMPLATE: (id: string) =>
      `/scheduling/templates/${encodeURIComponent(id)}/reactivate`,
    WEEKLY_SAVE: '/scheduling/weekly',
    WEEKLY_COPY: '/scheduling/weekly/copy',
    WEEKLY_STAFF: (staffId: string) =>
      `/scheduling/weekly/staff/${encodeURIComponent(staffId)}`,
    WEEKLY_TEAM: '/scheduling/weekly/team',
    PREFERENCES: '/scheduling/preferences',
    PREFERENCE_BY_ID: (id: string) =>
      `/scheduling/preferences/${encodeURIComponent(id)}`,
    CHECK_CONFLICT: '/scheduling/preferences/check-conflict',
    OVERRIDES: '/scheduling/overrides',
    OVERRIDE_SWAP: '/scheduling/overrides/swap',
    OVERRIDE_REVIEW: (id: string) =>
      `/scheduling/overrides/${encodeURIComponent(id)}/review`,
    OVERRIDE_BY_ID: (id: string) =>
      `/scheduling/overrides/${encodeURIComponent(id)}`,
    BLOCKED_TIME: '/scheduling/blocked-time',
    BLOCKED_TIME_BULK: '/scheduling/blocked-time/bulk',
    BLOCKED_TIME_BY_ID: (id: string) =>
      `/scheduling/blocked-time/${encodeURIComponent(id)}`,
  },
  STAFF_ATTENDANCE: {
    CHECK_IN: '/attendance/check-in',
    CHECK_OUT: '/attendance/check-out',
    KIOSK_PUNCH: '/attendance/kiosk/punch',
    MANUAL_ENTRY: '/attendance/manual',
    DAILY: '/attendance/daily',
    CURRENTLY_CHECKED_IN: '/attendance/currently-checked-in',
    ME: '/attendance/me',
    POLICY_EFFECTIVE: '/attendance/policies/effective',
    POLICY_ORGANIZATION: '/attendance/policies/organization',
    POLICY_BRANCH: (branchId: string) =>
      `/attendance/policies/branch/${encodeURIComponent(branchId)}`,
    CORRECTIONS_REQUEST: '/attendance/corrections/request',
    CORRECTIONS_PENDING: '/attendance/corrections/pending',
    CORRECTIONS_MY: '/attendance/corrections/my',
    CORRECTION_APPROVE: (id: string) =>
      `/attendance/corrections/${encodeURIComponent(id)}/approve`,
    CORRECTION_REJECT: (id: string) =>
      `/attendance/corrections/${encodeURIComponent(id)}/reject`,
    APPROVAL_PERIOD_REVIEW: '/attendance/approvals/period-review',
    APPROVAL_PERIOD_APPROVE: '/attendance/approvals/period/approve',
    APPROVAL_PERIOD_APPROVE_ALL_CLEAN: '/attendance/approvals/period/approve-all-clean',
    APPROVAL_PERIOD_REOPEN: (id: string) =>
      `/attendance/approvals/period/${encodeURIComponent(id)}/reopen`,
    APPROVAL_PAYROLL_READY: '/attendance/approvals/payroll-ready',
    SUMMARY_OVERVIEW: '/attendance/summary/overview',
    SUMMARY_MONTHLY: '/attendance/summary/monthly',
    SUMMARY_MONTHLY_RECALCULATE: '/attendance/summary/monthly/recalculate',
    SUMMARY_MONTHLY_EXPORT: '/attendance/summary/monthly/export',
  },
  STAFF_LEAVE: {
    TYPES: '/leave/types',
    TYPE_BY_ID: (id: string) => `/leave/types/${encodeURIComponent(id)}`,
    TYPE_STATUS: (id: string) => `/leave/types/${encodeURIComponent(id)}/status`,
    TYPE_SEED_DEFAULTS: '/leave/types/seed-defaults',
    BALANCES: '/leave/balances',
    MY_BALANCES: '/leave/balances/my-balances',
    BALANCE_TRANSACTIONS: '/leave/balances/transactions',
    BALANCES_INITIALIZE: '/leave/balances/initialize',
    BALANCES_ADJUST: '/leave/balances/adjust',
    BALANCES_PROCESS_ACCRUAL: '/leave/balances/process-monthly-accrual',
    BALANCES_CARRY_FORWARD: '/leave/balances/process-year-end-carry-forward',
    REQUESTS: '/leave/requests',
    MY_REQUESTS: '/leave/requests/my-requests',
    REQUEST_BY_ID: (id: string) => `/leave/requests/${encodeURIComponent(id)}`,
    REQUEST_CANCEL: (id: string) => `/leave/requests/${encodeURIComponent(id)}/cancel`,
    APPROVALS_PENDING: '/leave/approvals/pending',
    APPROVAL_REVIEW: (id: string) => `/leave/approvals/${encodeURIComponent(id)}/review`,
    APPROVAL_HISTORY: (id: string) => `/leave/approvals/${encodeURIComponent(id)}/history`,
    CALENDAR: '/leave/calendar',
    BLACKOUT: '/leave/blackout',
    BLACKOUT_BY_ID: (id: string) => `/leave/blackout/${encodeURIComponent(id)}`,
    REPORTS_SUMMARY: '/leave/reports/summary',
    REPORTS_EXPORT_CSV: '/leave/reports/export-csv',
  },
  STORAGE: {
    UPLOAD: '/storage/upload',
    DELETE: '/storage',
    FILE: '/storage/file',
  },
  SERVICE_CATEGORIES: {
    TREE: '/service-categories/tree',
    CHECK_SLUG: '/service-categories/check-slug',
    REORDER: '/service-categories/reorder',
    LIST_CREATE: '/service-categories',
    BY_ID: (id: string) => `/service-categories/${encodeURIComponent(id)}`,
    STATUS: (id: string) => `/service-categories/${encodeURIComponent(id)}/status`,
    BRANCH_SETTINGS: (id: string, branchId: string) =>
      `/service-categories/${encodeURIComponent(id)}/branches/${encodeURIComponent(branchId)}`,
    MEDIA: (id: string) => `/service-categories/${encodeURIComponent(id)}/media`,
    MEDIA_BY_ID: (id: string, mediaId: string) =>
      `/service-categories/${encodeURIComponent(id)}/media/${encodeURIComponent(mediaId)}`,
  },
  SERVICES: {
    LIST_CREATE: '/services',
    CHECK_SLUG: '/services/check-slug',
    RESOLVE_PRICE: '/services/resolve-price',
    BULK_PRICE_ADJUSTMENT: '/services/bulk-price-adjustment',
    BY_ID: (id: string) => `/services/${encodeURIComponent(id)}`,
    QUICK_PRICE: (id: string) => `/services/${encodeURIComponent(id)}/quick-price`,
    QUICK_STATUS: (id: string) => `/services/${encodeURIComponent(id)}/quick-status`,
    PRICING: (id: string) => `/services/${encodeURIComponent(id)}/pricing`,
    PRICING_BY_ID: (id: string, overrideId: string) =>
      `/services/${encodeURIComponent(id)}/pricing/${encodeURIComponent(overrideId)}`,
    MEDIA: (id: string) => `/services/${encodeURIComponent(id)}/media`,
    MEDIA_BY_ID: (id: string, mediaId: string) =>
      `/services/${encodeURIComponent(id)}/media/${encodeURIComponent(mediaId)}`,
    MEDIA_REORDER: (id: string) => `/services/${encodeURIComponent(id)}/media/reorder`,
    BRANCH_AVAILABILITY: (id: string) =>
      `/services/${encodeURIComponent(id)}/branch-availability`,
    COMMISSION: (id: string) => `/services/${encodeURIComponent(id)}/commission`,
    REQUIRED_PRODUCTS: (id: string) =>
      `/services/${encodeURIComponent(id)}/required-products`,
    REQUIRED_PRODUCT_BY_ID: (id: string, mappingId: string) =>
      `/services/${encodeURIComponent(id)}/required-products/${encodeURIComponent(mappingId)}`,
    REQUIRED_RESOURCES: (id: string) =>
      `/services/${encodeURIComponent(id)}/required-resources`,
    REQUIRED_RESOURCE_BY_ID: (id: string, mappingId: string) =>
      `/services/${encodeURIComponent(id)}/required-resources/${encodeURIComponent(mappingId)}`,
  },
  RESOURCES: {
    TYPES: '/resource-types',
  },
  SERVICE_PACKAGES: {
    LIST_CREATE: '/service-packages',
    CHECK_SLUG: '/service-packages/check-slug',
    ANALYTICS_SUMMARY: '/service-packages/analytics/summary',
    LOOKUP_CUSTOMERS: '/service-packages/lookup/customers',
    LOOKUP_STAFF: '/service-packages/lookup/staff',
    PURCHASES: '/service-packages/purchases',
    PURCHASES_EXPIRING: '/service-packages/purchases/expiring',
    PURCHASES_RECONCILE_EXPIRY: '/service-packages/purchases/reconcile-expiry',
    PURCHASE_BY_ID: (purchaseId: string) =>
      `/service-packages/purchases/${encodeURIComponent(purchaseId)}`,
    PURCHASE_CANCELLATION_PREVIEW: (purchaseId: string) =>
      `/service-packages/purchases/${encodeURIComponent(purchaseId)}/cancellation-preview`,
    PURCHASE_CANCEL: (purchaseId: string) =>
      `/service-packages/purchases/${encodeURIComponent(purchaseId)}/cancel`,
    PURCHASE_REDEEM: (purchaseId: string) =>
      `/service-packages/purchases/${encodeURIComponent(purchaseId)}/redeem`,
    PURCHASE_REVERSE_LOG: (purchaseId: string, usageLogId: string) =>
      `/service-packages/purchases/${encodeURIComponent(purchaseId)}/usage-logs/${encodeURIComponent(usageLogId)}/reverse`,
    CUSTOMER_PURCHASES: (customerId: string) =>
      `/service-packages/customers/${encodeURIComponent(customerId)}/purchases`,
    CUSTOMER_ELIGIBLE: (customerId: string) =>
      `/service-packages/customers/${encodeURIComponent(customerId)}/eligible-packages`,
    BY_ID: (id: string) => `/service-packages/${encodeURIComponent(id)}`,
    STATUS: (id: string) => `/service-packages/${encodeURIComponent(id)}/status`,
    MEDIA: (id: string) => `/service-packages/${encodeURIComponent(id)}/media`,
    COMPOSITION: (id: string) =>
      `/service-packages/${encodeURIComponent(id)}/composition`,
    ITEMS: (id: string) => `/service-packages/${encodeURIComponent(id)}/items`,
    ITEM_BY_ID: (id: string, itemId: string) =>
      `/service-packages/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}`,
    BRANCH_AVAILABILITY: (id: string) =>
      `/service-packages/${encodeURIComponent(id)}/branch-availability`,
    SELL: (id: string) => `/service-packages/${encodeURIComponent(id)}/sell`,
  },
  CUSTOMER_PORTAL_PACKAGES: {
    LINK_INITIATE: '/customer-portal/packages/link/initiate',
    LINK_VERIFY: '/customer-portal/packages/link/verify',
    MY_LIST: '/customer-portal/packages/my',
    MY_DETAIL: (purchaseId: string) =>
      `/customer-portal/packages/my/${encodeURIComponent(purchaseId)}`,
  },
  ADDONS: {
    LIST_CREATE: '/addons',
    CHECK_SLUG: '/addons/check-slug',
    PRODUCTS_SEARCH: '/addons/products/search',
    SERVICES_SEARCH: '/addons/services/search',
    ELIGIBLE: '/addons/eligible',
    BY_ID: (id: string) => `/addons/${encodeURIComponent(id)}`,
    STATUS: (id: string) => `/addons/${encodeURIComponent(id)}/status`,
    IMAGE: (id: string) => `/addons/${encodeURIComponent(id)}/image`,
    SERVICES: (id: string) => `/addons/${encodeURIComponent(id)}/services`,
    SERVICE_BY_ID: (id: string, serviceId: string) =>
      `/addons/${encodeURIComponent(id)}/services/${encodeURIComponent(serviceId)}`,
    BRANCH_AVAILABILITY: (id: string) =>
      `/addons/${encodeURIComponent(id)}/branch-availability`,
    STOCK_STATUS: (id: string) =>
      `/addons/${encodeURIComponent(id)}/stock-status`,
    COMMISSION: (id: string) => `/addons/${encodeURIComponent(id)}/commission`,
    COMMISSION_EVALUATE: (id: string) =>
      `/addons/${encodeURIComponent(id)}/commission/evaluate`,
  },
} as const;
