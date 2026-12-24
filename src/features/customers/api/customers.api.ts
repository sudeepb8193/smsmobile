import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  AddressAutocompleteSuggestion,
  CreateCustomerPayload,
  CrmSegmentRecord,
  CustomerAddressRecord,
  CustomerBranchRef,
  CustomerFavoritesResponse,
  CustomerListQuery,
  CustomerLtvMetrics,
  CustomerMergePreview,
  CustomerNoteRecord,
  CustomerPreferencesRecord,
  CustomerRecord,
  CustomerTagItem,
  CustomerTimelineDetailResponse,
  CustomerTimelineResponse,
  DuplicateCheckResult,
  ExecuteCustomerMergePayload,
  PaginatedCustomerResponse,
  PickedAddressFields,
  PortalCrmSummary,
  PortalProfileResponse,
  QuarantinedRefundRecord,
  QuickAddCustomerPayload,
  SegmentMemberRecord,
  UpdateCustomerPayload,
} from '../types';

function orgConfig(orgId?: string | null) {
  return orgId ? { headers: { 'x-organization-id': orgId } } : undefined;
}

function buildQuery(params: Record<string, unknown> = {}): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '' && val !== 'all') {
      query.set(key, String(val));
    }
  });
  const str = query.toString();
  return str ? `?${str}` : '';
}

function normalizePaginated<T>(
  raw: Partial<PaginatedCustomerResponse<T>> | undefined,
  page: number,
  limit: number,
): PaginatedCustomerResponse<T> {
  const items = Array.isArray(raw?.items)
    ? raw.items
    : Array.isArray(raw?.data)
      ? raw.data
      : [];
  const total = raw?.pagination?.totalRecords ?? raw?.total ?? items.length;
  const currentPage = raw?.pagination?.currentPage ?? raw?.page ?? page;
  const pageSize = raw?.pagination?.pageSize ?? raw?.limit ?? limit;
  const totalPages =
    raw?.pagination?.totalPages ??
    raw?.totalPages ??
    Math.max(1, Math.ceil(total / pageSize));

  return {
    ...raw,
    items,
    total,
    page: currentPage,
    limit: pageSize,
    totalPages,
    pagination: {
      currentPage,
      pageSize,
      totalRecords: total,
      totalPages,
      hasNextPage: raw?.pagination?.hasNextPage ?? currentPage < totalPages,
      hasPreviousPage: raw?.pagination?.hasPreviousPage ?? currentPage > 1,
    },
  };
}

export const customersApi = {
  // ---------------------------------------------------------------------------
  // CUSTOMER DIRECTORY & CRUD
  // ---------------------------------------------------------------------------
  async fetchCustomers(
    params: CustomerListQuery = {},
    orgId?: string | null,
  ): Promise<PaginatedCustomerResponse<CustomerRecord>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 10;
    const qs = buildQuery({ ...params, page, limit });
    const raw = await apiClient.get<PaginatedCustomerResponse<CustomerRecord>>(
      `${API_ENDPOINTS.CUSTOMERS.LIST_CREATE}${qs}`,
      orgConfig(orgId),
    );
    return normalizePaginated(raw, page, limit);
  },

  async fetchCustomerById(
    id: string,
    orgId?: string | null,
  ): Promise<CustomerRecord> {
    return apiClient.get<CustomerRecord>(
      API_ENDPOINTS.CUSTOMERS.BY_ID(id),
      orgConfig(orgId),
    );
  },

  async checkCustomerDuplicates(
    params: {
      email?: string;
      phoneNumber?: string;
      phoneCountryCode?: string;
      excludeId?: string;
      registeredBranchId?: string;
    },
    orgId?: string | null,
  ): Promise<DuplicateCheckResult> {
    const qs = buildQuery({ ...params });
    return apiClient.get<DuplicateCheckResult>(
      `${API_ENDPOINTS.CUSTOMERS.DUPLICATE_CHECK}${qs}`,
      orgConfig(orgId),
    );
  },

  async createCustomer(
    payload: CreateCustomerPayload,
    orgId?: string | null,
  ): Promise<CustomerRecord> {
    return apiClient.post<CustomerRecord>(
      API_ENDPOINTS.CUSTOMERS.LIST_CREATE,
      payload,
      orgConfig(orgId),
    );
  },

  async quickAddCustomer(
    payload: QuickAddCustomerPayload,
    orgId?: string | null,
  ): Promise<CustomerRecord> {
    return apiClient.post<CustomerRecord>(
      API_ENDPOINTS.CUSTOMERS.QUICK_ADD,
      payload,
      orgConfig(orgId),
    );
  },

  async updateCustomer(
    id: string,
    payload: UpdateCustomerPayload,
    orgId?: string | null,
  ): Promise<CustomerRecord> {
    return apiClient.patch<CustomerRecord>(
      API_ENDPOINTS.CUSTOMERS.BY_ID(id),
      payload,
      orgConfig(orgId),
    );
  },

  async updateCustomerStatus(
    id: string,
    payload: { status: string; reason?: string },
    orgId?: string | null,
  ): Promise<CustomerRecord> {
    return apiClient.patch<CustomerRecord>(
      API_ENDPOINTS.CUSTOMERS.STATUS(id),
      payload,
      orgConfig(orgId),
    );
  },

  async archiveCustomer(
    id: string,
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.delete(
      API_ENDPOINTS.CUSTOMERS.BY_ID(id),
      orgConfig(orgId),
    );
  },

  async exportCustomersCsv(
    params: CustomerListQuery = {},
    orgId?: string | null,
  ): Promise<string> {
    const qs = buildQuery({ ...params });
    const res = await apiClient.get<string>(
      `${API_ENDPOINTS.CUSTOMERS.EXPORT}${qs}`,
      {
        ...(orgConfig(orgId) ?? {}),
        responseType: 'text',
      },
    );
    return typeof res === 'string' ? res : JSON.stringify(res ?? '');
  },

  // ---------------------------------------------------------------------------
  // CONTACT VERIFICATION
  // ---------------------------------------------------------------------------
  async sendEmailVerification(
    customerId: string,
    orgId?: string | null,
  ): Promise<{ expiresInMinutes?: number; token?: string; devToken?: string }> {
    return apiClient.post(
      API_ENDPOINTS.CUSTOMERS.VERIFY_EMAIL_SEND(customerId),
      {},
      orgConfig(orgId),
    );
  },

  async confirmEmailVerification(
    token: string,
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.post(
      API_ENDPOINTS.CUSTOMERS.VERIFY_EMAIL_CONFIRM,
      { token },
      orgConfig(orgId),
    );
  },

  async sendPhoneVerification(
    customerId: string,
    orgId?: string | null,
  ): Promise<{ expiresInMinutes?: number; otp?: string; devOtp?: string }> {
    return apiClient.post(
      API_ENDPOINTS.CUSTOMERS.VERIFY_PHONE_SEND(customerId),
      {},
      orgConfig(orgId),
    );
  },

  async confirmPhoneVerification(
    customerId: string,
    otp: string,
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.post(
      API_ENDPOINTS.CUSTOMERS.VERIFY_PHONE_CONFIRM(customerId),
      { otp },
      orgConfig(orgId),
    );
  },

  // ---------------------------------------------------------------------------
  // ADDRESSES, PREFERENCES, NOTES, TAGS & AUTOCOMPLETE
  // ---------------------------------------------------------------------------
  async addCustomerAddress(
    customerId: string,
    payload: Omit<CustomerAddressRecord, 'id'>,
    orgId?: string | null,
  ): Promise<CustomerAddressRecord> {
    return apiClient.post<CustomerAddressRecord>(
      API_ENDPOINTS.CUSTOMERS.ADDRESSES(customerId),
      payload,
      orgConfig(orgId),
    );
  },

  async updateCustomerAddress(
    customerId: string,
    addressId: string,
    payload: Partial<Omit<CustomerAddressRecord, 'id'>>,
    orgId?: string | null,
  ): Promise<CustomerAddressRecord> {
    return apiClient.patch<CustomerAddressRecord>(
      API_ENDPOINTS.CUSTOMERS.ADDRESS_BY_ID(customerId, addressId),
      payload,
      orgConfig(orgId),
    );
  },

  async deleteCustomerAddress(
    customerId: string,
    addressId: string,
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.delete(
      API_ENDPOINTS.CUSTOMERS.ADDRESS_BY_ID(customerId, addressId),
      orgConfig(orgId),
    );
  },

  async fetchAddressSuggestions(
    input: string,
    countryCode?: string,
    sessionToken?: string,
  ): Promise<AddressAutocompleteSuggestion[]> {
    const qs = buildQuery({
      input,
      countryCode: countryCode || undefined,
      sessionToken: sessionToken || undefined,
    });
    const res = await apiClient.get<{
      predictions?: AddressAutocompleteSuggestion[];
      suggestions?: AddressAutocompleteSuggestion[];
    } | AddressAutocompleteSuggestion[]>(
      `${API_ENDPOINTS.ADDRESS_AUTOCOMPLETE.SUGGESTIONS}${qs}`,
    );
    if (Array.isArray(res)) return res;
    return res?.predictions ?? res?.suggestions ?? [];
  },

  async fetchAddressDetails(
    placeId: string,
    sessionToken?: string,
  ): Promise<PickedAddressFields> {
    const qs = buildQuery({
      placeId,
      sessionToken: sessionToken || undefined,
    });
    const res = await apiClient.get<
      | { address?: Partial<PickedAddressFields> & { streetAddress?: string; zipCode?: string } }
      | (Partial<PickedAddressFields> & { streetAddress?: string; zipCode?: string })
    >(`${API_ENDPOINTS.ADDRESS_AUTOCOMPLETE.DETAILS}${qs}`);
    const d =
      res && typeof res === 'object' && 'address' in res && res.address
        ? res.address
        : (res as Partial<PickedAddressFields> & { streetAddress?: string; zipCode?: string }) ??
          {};
    return {
      addressLine1: d.addressLine1 || d.streetAddress || '',
      addressLine2: d.addressLine2 || '',
      city: d.city || '',
      state: d.state || '',
      postalCode: d.postalCode || d.zipCode || '',
      countryCode: (d.countryCode || 'IN').toUpperCase().slice(0, 2),
    };
  },

  async updateCustomerPreferences(
    customerId: string,
    payload: Partial<CustomerPreferencesRecord>,
    orgId?: string | null,
  ): Promise<CustomerPreferencesRecord> {
    return apiClient.put<CustomerPreferencesRecord>(
      API_ENDPOINTS.CUSTOMERS.PREFERENCES(customerId),
      payload,
      orgConfig(orgId),
    );
  },

  async fetchCustomerNotes(
    customerId: string,
    params: { page?: number; limit?: number } = {},
    orgId?: string | null,
  ): Promise<PaginatedCustomerResponse<CustomerNoteRecord>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 20;
    const qs = buildQuery({ page, limit });
    const raw = await apiClient.get<PaginatedCustomerResponse<CustomerNoteRecord>>(
      `${API_ENDPOINTS.CUSTOMERS.NOTES(customerId)}${qs}`,
      orgConfig(orgId),
    );
    return normalizePaginated(raw, page, limit);
  },

  async addCustomerNote(
    customerId: string,
    payload: { noteText: string; visibility: 'all_staff' | 'managers_only' },
    orgId?: string | null,
  ): Promise<CustomerNoteRecord> {
    return apiClient.post<CustomerNoteRecord>(
      API_ENDPOINTS.CUSTOMERS.NOTES(customerId),
      payload,
      orgConfig(orgId),
    );
  },

  async fetchTagSuggestions(
    q = '',
    orgId?: string | null,
  ): Promise<CustomerTagItem[]> {
    const qs = buildQuery({ q });
    const res = await apiClient.get<
      | { suggestions?: CustomerTagItem[]; items?: CustomerTagItem[] }
      | CustomerTagItem[]
    >(
      `${API_ENDPOINTS.CUSTOMERS.TAG_SUGGESTIONS}${qs}`,
      orgConfig(orgId),
    );
    if (Array.isArray(res)) return res;
    return res?.suggestions ?? res?.items ?? [];
  },

  async assignCustomerTag(
    customerId: string,
    payload: { tagName: string; tagColor?: string },
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.post(
      API_ENDPOINTS.CUSTOMERS.TAGS(customerId),
      payload,
      orgConfig(orgId),
    );
  },

  async removeCustomerTag(
    customerId: string,
    tagId: string,
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.delete(
      API_ENDPOINTS.CUSTOMERS.TAG_BY_ID(customerId, tagId),
      orgConfig(orgId),
    );
  },

  // ---------------------------------------------------------------------------
  // MERGE & LOOKUPS
  // ---------------------------------------------------------------------------
  async fetchMergePreview(
    survivingId: string,
    mergedId: string,
    orgId?: string | null,
  ): Promise<CustomerMergePreview> {
    return apiClient.get<CustomerMergePreview>(
      API_ENDPOINTS.CUSTOMERS.MERGE_PREVIEW(survivingId, mergedId),
      orgConfig(orgId),
    );
  },

  async executeCustomerMerge(
    payload: ExecuteCustomerMergePayload,
    orgId?: string | null,
  ): Promise<{ survivingCustomerId?: string }> {
    return apiClient.post<{ survivingCustomerId?: string }>(
      API_ENDPOINTS.CUSTOMERS.MERGE,
      payload,
      orgConfig(orgId),
    );
  },

  async lookupBranches(orgId?: string | null): Promise<CustomerBranchRef[]> {
    const res = await apiClient.get<
      | { items?: CustomerBranchRef[]; branches?: CustomerBranchRef[]; data?: CustomerBranchRef[] }
      | CustomerBranchRef[]
    >(`${API_ENDPOINTS.BRANCHES.LIST}?limit=100`, orgConfig(orgId));
    if (Array.isArray(res)) return res;
    return res?.items ?? res?.branches ?? res?.data ?? [];
  },

  async lookupStaff(
    branchId?: string | null,
    orgId?: string | null,
  ): Promise<{ id: string; fullName: string; employeeCode?: string | null }[]> {
    const qs = buildQuery({ branchId: branchId || undefined });
    const res = await apiClient.get<
      | { items?: { id: string; fullName: string; employeeCode?: string | null }[]; staff?: { id: string; fullName: string; employeeCode?: string | null }[] }
      | { id: string; fullName: string; employeeCode?: string | null }[]
    >(`${API_ENDPOINTS.SERVICE_PACKAGES.LOOKUP_STAFF}${qs}`, orgConfig(orgId));
    if (Array.isArray(res)) return res;
    return res?.items ?? res?.staff ?? [];
  },

  async lookupServices(
    orgId?: string | null,
  ): Promise<{ id: string; name: string; baseDurationMinutes?: number }[]> {
    const res = await apiClient.get<
      | { items?: { id: string; name: string; baseDurationMinutes?: number }[]; data?: { id: string; name: string; baseDurationMinutes?: number }[] }
      | { id: string; name: string; baseDurationMinutes?: number }[]
    >(`${API_ENDPOINTS.SERVICES.LIST_CREATE}?status=active&limit=100`, orgConfig(orgId));
    if (Array.isArray(res)) return res;
    return res?.items ?? res?.data ?? [];
  },

  // ---------------------------------------------------------------------------
  // MODULE 16: CRM TIMELINE, FAVORITES, LTV, SEGMENTS & QUARANTINE
  // ---------------------------------------------------------------------------
  async getCustomerTimeline(
    customerId: string,
    params: {
      category?: string;
      branchId?: string;
      startDate?: string;
      endDate?: string;
      cursor?: string;
      limit?: number;
    } = {},
    orgId?: string | null,
  ): Promise<CustomerTimelineResponse> {
    const qs = buildQuery({ ...params });
    return apiClient.get<CustomerTimelineResponse>(
      `${API_ENDPOINTS.CUSTOMERS.TIMELINE(customerId)}${qs}`,
      orgConfig(orgId),
    );
  },

  async getCustomerTimelineEventDetails(
    customerId: string,
    eventId: string,
    orgId?: string | null,
  ): Promise<CustomerTimelineDetailResponse> {
    return apiClient.get<CustomerTimelineDetailResponse>(
      API_ENDPOINTS.CUSTOMERS.TIMELINE_EVENT_DETAILS(customerId, eventId),
      orgConfig(orgId),
    );
  },

  async getCustomerFavorites(
    customerId: string,
    orgId?: string | null,
  ): Promise<CustomerFavoritesResponse> {
    return apiClient.get<CustomerFavoritesResponse>(
      API_ENDPOINTS.CUSTOMERS.FAVORITES(customerId),
      orgConfig(orgId),
    );
  },

  async addCustomerFavorite(
    customerId: string,
    payload: { favoriteType: 'service' | 'staff'; serviceId?: string; staffId?: string },
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.post(
      API_ENDPOINTS.CUSTOMERS.FAVORITES(customerId),
      payload,
      orgConfig(orgId),
    );
  },

  async confirmCustomerFavoriteSuggestion(
    customerId: string,
    favoriteId: string,
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.post(
      API_ENDPOINTS.CUSTOMERS.FAVORITE_CONFIRM(customerId, favoriteId),
      {},
      orgConfig(orgId),
    );
  },

  async dismissCustomerFavoriteSuggestion(
    customerId: string,
    favoriteId: string,
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.post(
      API_ENDPOINTS.CUSTOMERS.FAVORITE_DISMISS(customerId, favoriteId),
      {},
      orgConfig(orgId),
    );
  },

  async removeCustomerFavorite(
    customerId: string,
    favoriteId: string,
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.delete(
      API_ENDPOINTS.CUSTOMERS.FAVORITE_BY_ID(customerId, favoriteId),
      orgConfig(orgId),
    );
  },

  async getCustomerMetrics(
    customerId: string,
    orgId?: string | null,
  ): Promise<CustomerLtvMetrics> {
    return apiClient.get<CustomerLtvMetrics>(
      API_ENDPOINTS.CUSTOMERS.METRICS(customerId),
      orgConfig(orgId),
    );
  },

  async recalculateCustomerMetrics(
    customerId: string,
    orgId?: string | null,
  ): Promise<CustomerLtvMetrics> {
    return apiClient.post<CustomerLtvMetrics>(
      API_ENDPOINTS.CUSTOMERS.METRICS_RECALCULATE(customerId),
      {},
      orgConfig(orgId),
    );
  },

  async getCrmSegments(
    params: {
      search?: string;
      segmentType?: string;
      status?: string;
      page?: number;
      limit?: number;
    } = {},
    orgId?: string | null,
  ): Promise<PaginatedCustomerResponse<CrmSegmentRecord>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 10;
    const qs = buildQuery({ ...params, page, limit });
    const raw = await apiClient.get<PaginatedCustomerResponse<CrmSegmentRecord>>(
      `${API_ENDPOINTS.CRM.SEGMENTS}${qs}`,
      orgConfig(orgId),
    );
    return normalizePaginated(raw, page, limit);
  },

  async getCrmSegmentDetail(
    segmentId: string,
    orgId?: string | null,
  ): Promise<CrmSegmentRecord> {
    return apiClient.get<CrmSegmentRecord>(
      API_ENDPOINTS.CRM.SEGMENT_BY_ID(segmentId),
      orgConfig(orgId),
    );
  },

  async createCrmSegment(
    payload: {
      name: string;
      description?: string;
      segmentType: 'dynamic_rule' | 'manual';
      status?: 'active' | 'inactive';
      ruleCriteria?: unknown;
    },
    orgId?: string | null,
  ): Promise<CrmSegmentRecord> {
    return apiClient.post<CrmSegmentRecord>(
      API_ENDPOINTS.CRM.SEGMENTS,
      payload,
      orgConfig(orgId),
    );
  },

  async updateCrmSegment(
    segmentId: string,
    payload: {
      name?: string;
      description?: string;
      status?: 'active' | 'inactive';
      ruleCriteria?: unknown;
    },
    orgId?: string | null,
  ): Promise<CrmSegmentRecord> {
    return apiClient.patch<CrmSegmentRecord>(
      API_ENDPOINTS.CRM.SEGMENT_BY_ID(segmentId),
      payload,
      orgConfig(orgId),
    );
  },

  async deleteCrmSegment(
    segmentId: string,
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.delete(
      API_ENDPOINTS.CRM.SEGMENT_BY_ID(segmentId),
      orgConfig(orgId),
    );
  },

  async recalculateCrmSegment(
    segmentId: string,
    orgId?: string | null,
  ): Promise<CrmSegmentRecord> {
    return apiClient.post<CrmSegmentRecord>(
      API_ENDPOINTS.CRM.SEGMENT_RECALCULATE(segmentId),
      {},
      orgConfig(orgId),
    );
  },

  async getCrmSegmentMembers(
    segmentId: string,
    params: { search?: string; page?: number; limit?: number } = {},
    orgId?: string | null,
  ): Promise<PaginatedCustomerResponse<SegmentMemberRecord>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 10;
    const qs = buildQuery({ ...params, page, limit });
    const raw = await apiClient.get<PaginatedCustomerResponse<SegmentMemberRecord>>(
      `${API_ENDPOINTS.CRM.SEGMENT_MEMBERS(segmentId)}${qs}`,
      orgConfig(orgId),
    );
    return normalizePaginated(raw, page, limit);
  },

  async addCrmSegmentMembers(
    segmentId: string,
    customerIds: string[],
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.post(
      API_ENDPOINTS.CRM.SEGMENT_MEMBERS(segmentId),
      { customerIds },
      orgConfig(orgId),
    );
  },

  async removeCrmSegmentMember(
    segmentId: string,
    customerId: string,
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.delete(
      API_ENDPOINTS.CRM.SEGMENT_MEMBER_BY_ID(segmentId, customerId),
      orgConfig(orgId),
    );
  },

  async getQuarantinedRefunds(
    params: { reviewStatus?: string; page?: number; limit?: number } = {},
    orgId?: string | null,
  ): Promise<PaginatedCustomerResponse<QuarantinedRefundRecord>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 10;
    const qs = buildQuery({ ...params, page, limit });
    const raw = await apiClient.get<
      PaginatedCustomerResponse<QuarantinedRefundRecord>
    >(`${API_ENDPOINTS.CRM.QUARANTINE_REFUNDS}${qs}`, orgConfig(orgId));
    return normalizePaginated(raw, page, limit);
  },

  async resolveQuarantinedRefund(
    quarantineId: string,
    payload: { approvedRefundAmount: number; resolutionNote: string },
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.post(
      API_ENDPOINTS.CRM.QUARANTINE_RESOLVE(quarantineId),
      payload,
      orgConfig(orgId),
    );
  },

  // ---------------------------------------------------------------------------
  // CUSTOMER PORTAL SELF-SERVICE
  // ---------------------------------------------------------------------------
  async getPortalProfile(): Promise<PortalProfileResponse> {
    return apiClient.get<PortalProfileResponse>(
      API_ENDPOINTS.CUSTOMER_PORTAL.PROFILE,
    );
  },

  async updatePortalProfile(
    payload: Record<string, unknown>,
  ): Promise<CustomerRecord> {
    return apiClient.patch<CustomerRecord>(
      API_ENDPOINTS.CUSTOMER_PORTAL.PROFILE,
      payload,
    );
  },

  async addPortalAddress(
    payload: Omit<CustomerAddressRecord, 'id'>,
  ): Promise<CustomerAddressRecord> {
    return apiClient.post<CustomerAddressRecord>(
      API_ENDPOINTS.CUSTOMER_PORTAL.ADDRESSES,
      payload,
    );
  },

  async updatePortalAddress(
    addressId: string,
    payload: Partial<Omit<CustomerAddressRecord, 'id'>>,
  ): Promise<CustomerAddressRecord> {
    return apiClient.patch<CustomerAddressRecord>(
      API_ENDPOINTS.CUSTOMER_PORTAL.ADDRESS_BY_ID(addressId),
      payload,
    );
  },

  async deletePortalAddress(addressId: string): Promise<void> {
    return apiClient.delete(API_ENDPOINTS.CUSTOMER_PORTAL.ADDRESS_BY_ID(addressId));
  },

  async getPortalCrmTimeline(
    params: {
      category?: string;
      branchId?: string;
      startDate?: string;
      endDate?: string;
      cursor?: string;
      limit?: number;
    } = {},
  ): Promise<CustomerTimelineResponse> {
    const qs = buildQuery({ ...params });
    return apiClient.get<CustomerTimelineResponse>(
      `${API_ENDPOINTS.CUSTOMER_PORTAL.CRM_TIMELINE}${qs}`,
    );
  },

  async getPortalCrmTimelineDetail(
    eventId: string,
  ): Promise<CustomerTimelineDetailResponse> {
    return apiClient.get<CustomerTimelineDetailResponse>(
      API_ENDPOINTS.CUSTOMER_PORTAL.CRM_TIMELINE_DETAIL(eventId),
    );
  },

  async getPortalCrmFavorites(): Promise<CustomerFavoritesResponse> {
    return apiClient.get<CustomerFavoritesResponse>(
      API_ENDPOINTS.CUSTOMER_PORTAL.CRM_FAVORITES,
    );
  },

  async getPortalFavoriteTargets(): Promise<{
    services: { id: string; name: string; baseDurationMinutes?: number }[];
    staff: { id: string; fullName: string; employeeCode?: string | null }[];
  }> {
    return apiClient.get(API_ENDPOINTS.CUSTOMER_PORTAL.CRM_FAVORITE_TARGETS);
  },

  async addPortalCrmFavorite(payload: {
    favoriteType: 'service' | 'staff';
    serviceId?: string;
    staffId?: string;
  }): Promise<void> {
    return apiClient.post(
      API_ENDPOINTS.CUSTOMER_PORTAL.CRM_FAVORITES,
      payload,
    );
  },

  async confirmPortalFavoriteSuggestion(favoriteId: string): Promise<void> {
    return apiClient.post(
      API_ENDPOINTS.CUSTOMER_PORTAL.CRM_FAVORITE_CONFIRM(favoriteId),
      {},
    );
  },

  async dismissPortalFavoriteSuggestion(favoriteId: string): Promise<void> {
    return apiClient.post(
      API_ENDPOINTS.CUSTOMER_PORTAL.CRM_FAVORITE_DISMISS(favoriteId),
      {},
    );
  },

  async removePortalCrmFavorite(favoriteId: string): Promise<void> {
    return apiClient.delete(
      API_ENDPOINTS.CUSTOMER_PORTAL.CRM_FAVORITE_BY_ID(favoriteId),
    );
  },

  async getPortalCrmSummary(): Promise<PortalCrmSummary> {
    return apiClient.get<PortalCrmSummary>(
      API_ENDPOINTS.CUSTOMER_PORTAL.CRM_SUMMARY,
    );
  },
};
