import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  CreateLeadPayload,
  DueFollowUpsResponse,
  LeadBranchRef,
  LeadConversionPreviewResponse,
  LeadCustomerMatchResult,
  LeadDashboardResponse,
  LeadDetailRecord,
  LeadKanbanResponse,
  LeadListQuery,
  LeadRecord,
  LeadServiceRef,
  LeadStaffRef,
  PaginatedLeadsResponse,
  UpdateLeadPayload,
} from '../types';

function orgConfig(orgId?: string | null) {
  return orgId ? { headers: { 'x-organization-id': orgId } } : undefined;
}

function toQueryString(params: Record<string, unknown> = {}): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function normalizePaginated<T>(
  raw: Partial<PaginatedLeadsResponse<T>> | undefined,
  page: number,
  limit: number,
): PaginatedLeadsResponse<T> {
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

export const leadsApi = {
  async getLeadDashboard(
    params: { branchId?: string } = {},
    orgId?: string | null,
  ): Promise<LeadDashboardResponse> {
    return apiClient.get<LeadDashboardResponse>(
      `${API_ENDPOINTS.LEADS.DASHBOARD}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  async listLeads(
    params: LeadListQuery = {},
    orgId?: string | null,
  ): Promise<PaginatedLeadsResponse<LeadRecord>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 10;
    const raw = await apiClient.get<PaginatedLeadsResponse<LeadRecord>>(
      `${API_ENDPOINTS.LEADS.LIST_CREATE}${toQueryString({
        ...params,
        page,
        limit,
      })}`,
      orgConfig(orgId),
    );
    return normalizePaginated(raw, page, limit);
  },

  async getLeadsKanban(
    params: LeadListQuery = {},
    orgId?: string | null,
  ): Promise<LeadKanbanResponse> {
    return apiClient.get<LeadKanbanResponse>(
      `${API_ENDPOINTS.LEADS.KANBAN}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  async listMyLeads(
    params: LeadListQuery = {},
    orgId?: string | null,
  ): Promise<PaginatedLeadsResponse<LeadRecord>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 10;
    const raw = await apiClient.get<PaginatedLeadsResponse<LeadRecord>>(
      `${API_ENDPOINTS.LEADS.MY_LEADS}${toQueryString({
        ...params,
        page,
        limit,
      })}`,
      orgConfig(orgId),
    );
    return normalizePaginated(raw, page, limit);
  },

  async getDueFollowUps(
    params: {
      bucket?: string;
      branchId?: string;
      myLeads?: string | boolean;
      limit?: number;
    } = {},
    orgId?: string | null,
  ): Promise<DueFollowUpsResponse> {
    return apiClient.get<DueFollowUpsResponse>(
      `${API_ENDPOINTS.LEADS.DUE_FOLLOWUPS}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  async matchLeadCustomers(
    params: {
      email?: string;
      phoneNumber?: string;
      phoneCountryCode?: string;
      branchId?: string;
    } = {},
    orgId?: string | null,
  ): Promise<LeadCustomerMatchResult> {
    return apiClient.get<LeadCustomerMatchResult>(
      `${API_ENDPOINTS.LEADS.CUSTOMER_MATCH}${toQueryString({ ...params })}`,
      orgConfig(orgId),
    );
  },

  async getLeadDetail(
    id: string,
    orgId?: string | null,
  ): Promise<LeadDetailRecord> {
    return apiClient.get<LeadDetailRecord>(
      API_ENDPOINTS.LEADS.BY_ID(id),
      orgConfig(orgId),
    );
  },

  async createLead(
    payload: CreateLeadPayload,
    orgId?: string | null,
  ): Promise<{ lead?: LeadRecord } & LeadRecord> {
    return apiClient.post(
      API_ENDPOINTS.LEADS.LIST_CREATE,
      payload,
      orgConfig(orgId),
    );
  },

  async updateLead(
    id: string,
    payload: UpdateLeadPayload,
    orgId?: string | null,
  ): Promise<LeadRecord> {
    return apiClient.patch<LeadRecord>(
      API_ENDPOINTS.LEADS.BY_ID(id),
      payload,
      orgConfig(orgId),
    );
  },

  async deleteLead(id: string, orgId?: string | null): Promise<void> {
    return apiClient.delete(API_ENDPOINTS.LEADS.BY_ID(id), orgConfig(orgId));
  },

  async assignLead(
    id: string,
    payload: { staffId: string; confirmCrossBranch?: boolean },
    orgId?: string | null,
  ): Promise<{ staffName?: string }> {
    return apiClient.post(
      API_ENDPOINTS.LEADS.ASSIGN(id),
      payload,
      orgConfig(orgId),
    );
  },

  async previewAssignCrossBranch(
    staffId: string,
    branchIds: string[] = [],
    orgId?: string | null,
  ): Promise<{
    isCrossBranch?: boolean;
    mismatchedCount?: number;
    staffName?: string;
  }> {
    return apiClient.get(
      `${API_ENDPOINTS.LEADS.ASSIGN_PREVIEW}${toQueryString({
        staffId,
        branchIds: branchIds.filter(Boolean).join(','),
      })}`,
      orgConfig(orgId),
    );
  },

  async bulkAssignLeads(
    payload: {
      leadIds: string[];
      staffId: string;
      confirmCrossBranch?: boolean;
    },
    orgId?: string | null,
  ): Promise<{ reassignedCount?: number; staffName?: string }> {
    return apiClient.post(
      API_ENDPOINTS.LEADS.BULK_ASSIGN,
      payload,
      orgConfig(orgId),
    );
  },

  async logLeadFollowUp(
    id: string,
    payload: {
      followUpType: string;
      outcome: string;
      notes?: string;
      nextFollowUpAt?: string | null;
    },
    orgId?: string | null,
  ): Promise<{ promptConversion?: boolean }> {
    return apiClient.post(
      API_ENDPOINTS.LEADS.FOLLOWUPS(id),
      payload,
      orgConfig(orgId),
    );
  },

  async transitionLeadStatus(
    id: string,
    payload: { toStatus: string },
    orgId?: string | null,
  ): Promise<LeadRecord> {
    return apiClient.patch<LeadRecord>(
      API_ENDPOINTS.LEADS.STATUS(id),
      payload,
      orgConfig(orgId),
    );
  },

  async getLeadConversionPreview(
    id: string,
    orgId?: string | null,
  ): Promise<LeadConversionPreviewResponse> {
    return apiClient.get<LeadConversionPreviewResponse>(
      API_ENDPOINTS.LEADS.CONVERSION_PREVIEW(id),
      orgConfig(orgId),
    );
  },

  async convertLeadToCustomer(
    id: string,
    payload: {
      linkExistingCustomerId?: string;
      confirmFuzzyDuplicate?: boolean;
      marketingOptIn?: boolean;
      branchId?: string;
    },
    orgId?: string | null,
  ): Promise<{
    linkedExisting?: boolean;
    ingestedFollowUpsCount?: number;
    customer?: {
      id: string;
      fullName: string;
      customerCode: string;
      phoneCountryCode?: string | null;
      phoneNumber?: string | null;
      email?: string | null;
    };
  }> {
    return apiClient.post(
      API_ENDPOINTS.LEADS.CONVERT(id),
      payload,
      orgConfig(orgId),
    );
  },

  async markLeadLost(
    id: string,
    payload: { lostReasonCategory: string; lostReasonNotes?: string },
    orgId?: string | null,
  ): Promise<LeadRecord> {
    return apiClient.post(
      API_ENDPOINTS.LEADS.MARK_LOST(id),
      payload,
      orgConfig(orgId),
    );
  },

  async reopenLead(
    id: string,
    payload: { targetStatus?: string } = {},
    orgId?: string | null,
  ): Promise<LeadRecord> {
    return apiClient.post(
      API_ENDPOINTS.LEADS.REOPEN(id),
      payload,
      orgConfig(orgId),
    );
  },

  async updateLeadSettings(
    payload: { leadAutoAssignEnabled?: boolean },
    orgId?: string | null,
  ): Promise<void> {
    return apiClient.put(
      API_ENDPOINTS.LEADS.SETTINGS,
      payload,
      orgConfig(orgId),
    );
  },

  async lookupLeadBranches(orgId?: string | null): Promise<LeadBranchRef[]> {
    const res = await apiClient.get<LeadBranchRef[] | { items?: LeadBranchRef[] }>(
      API_ENDPOINTS.LEADS.LOOKUP_BRANCHES,
      orgConfig(orgId),
    );
    return Array.isArray(res) ? res : res?.items ?? [];
  },

  async lookupLeadServices(orgId?: string | null): Promise<LeadServiceRef[]> {
    const res = await apiClient.get<
      LeadServiceRef[] | { items?: LeadServiceRef[] }
    >(API_ENDPOINTS.LEADS.LOOKUP_SERVICES, orgConfig(orgId));
    return Array.isArray(res) ? res : res?.items ?? [];
  },

  async lookupLeadStaff(
    branchId?: string,
    orgId?: string | null,
  ): Promise<LeadStaffRef[]> {
    const res = await apiClient.get<LeadStaffRef[] | { items?: LeadStaffRef[] }>(
      `${API_ENDPOINTS.LEADS.LOOKUP_STAFF}${toQueryString({ branchId })}`,
      orgConfig(orgId),
    );
    return Array.isArray(res) ? res : res?.items ?? [];
  },
};
