import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  AvailableCatalogServiceItem,
  AvailableCatalogServicesResponse,
  BulkAssignServicesPayload,
  CreateOrUpdateCommissionOverridePayload,
  CreateOrUpdateDesignationPayload,
  CreateSkillPayload,
  SetBranchOverridePayload,
  StaffAssignedServicesResponse,
  StaffBranchAvailabilityResponse,
  StaffCommissionConfigResponse,
  StaffDesignationItem,
  StaffDesignationsResponse,
  StaffListFilters,
  StaffListResponse,
  StaffMasterProfile,
  StaffSkillItem,
  StaffSkillsResponse,
  UpdateServiceAssignmentPayload,
  UpdateSkillPayload,
} from '../types';

function orgParams(
  organizationId?: string | null,
  extra?: Record<string, string | number | undefined | null>,
): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (organizationId) {
    params.organizationId = organizationId;
  }
  if (extra) {
    Object.entries(extra).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        params[k] = v;
      }
    });
  }
  return params;
}

function normalizeStaffList(raw: unknown): StaffListResponse {
  if (Array.isArray(raw)) {
    const items = raw as StaffMasterProfile[];
    return { items, total: items.length, totalPages: 1 };
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const items =
      (Array.isArray(obj.items) ? obj.items : null) ??
      (Array.isArray(obj.data) ? obj.data : null) ??
      [];
    const pagination =
      (obj.pagination as StaffListResponse['pagination']) ??
      (obj.meta as StaffListResponse['pagination']);
    return {
      items: items as StaffMasterProfile[],
      pagination,
      total:
        pagination?.totalRecords ??
        pagination?.total ??
        (typeof obj.total === 'number' ? obj.total : (items as StaffMasterProfile[]).length),
      totalPages:
        pagination?.totalPages ??
        (typeof obj.totalPages === 'number' ? obj.totalPages : 1),
    };
  }
  return { items: [], total: 0, totalPages: 1 };
}

function normalizeCatalogResponse(raw: unknown): AvailableCatalogServicesResponse {
  if (Array.isArray(raw)) {
    const items = raw as AvailableCatalogServiceItem[];
    return { items, total: items.length, totalPages: 1 };
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const items =
      (Array.isArray(obj.items) ? obj.items : null) ??
      (Array.isArray(obj.data) ? obj.data : null) ??
      [];
    const pagination =
      (obj.pagination as AvailableCatalogServicesResponse['pagination']) ??
      (obj.meta as AvailableCatalogServicesResponse['pagination']);
    return {
      items: items as AvailableCatalogServiceItem[],
      pagination,
      total:
        pagination?.totalRecords ??
        (typeof obj.total === 'number'
          ? obj.total
          : (items as AvailableCatalogServiceItem[]).length),
      totalPages:
        pagination?.totalPages ??
        (typeof obj.totalPages === 'number' ? obj.totalPages : 1),
    };
  }
  return { items: [], total: 0, totalPages: 1 };
}

export const staffDesignationApi = {
  // Employee Directory & Master Profile (used for picking an employee / hero banner / self view)
  async fetchStaffList(filters: StaffListFilters = {}): Promise<StaffListResponse> {
    const raw = await apiClient.get<unknown>(API_ENDPOINTS.STAFF.LIST, {
      params: orgParams(filters.organizationId, {
        search: filters.search?.trim(),
        branchId: filters.branchId,
        employmentStatus:
          filters.employmentStatus && filters.employmentStatus !== 'all'
            ? filters.employmentStatus
            : undefined,
        page: filters.page ?? 1,
        limit: filters.limit ?? 15,
        sortBy: filters.sortBy ?? 'createdAt',
        sortOrder: filters.sortOrder ?? 'desc',
      }),
    });
    return normalizeStaffList(raw);
  },

  async fetchStaffById(
    staffId: string,
    organizationId?: string | null,
  ): Promise<StaffMasterProfile> {
    return apiClient.get<StaffMasterProfile>(API_ENDPOINTS.STAFF.BY_ID(staffId), {
      params: orgParams(organizationId),
    });
  },

  async fetchMyProfile(organizationId?: string | null): Promise<StaffMasterProfile> {
    return apiClient.get<StaffMasterProfile>(API_ENDPOINTS.STAFF.ME, {
      params: orgParams(organizationId),
    });
  },

  // Task 6.1: Designations
  async fetchDesignations(
    staffId: string,
    organizationId?: string | null,
  ): Promise<StaffDesignationsResponse> {
    const res = await apiClient.get<StaffDesignationsResponse>(
      API_ENDPOINTS.STAFF_DESIGNATION.DESIGNATIONS(staffId),
      { params: orgParams(organizationId) },
    );
    return {
      ...res,
      designations: Array.isArray(res?.designations) ? res.designations : [],
      primaryDesignation: res?.primaryDesignation ?? null,
    };
  },

  async createDesignation(
    staffId: string,
    payload: CreateOrUpdateDesignationPayload,
    organizationId?: string | null,
  ): Promise<StaffDesignationItem> {
    return apiClient.post<StaffDesignationItem>(
      API_ENDPOINTS.STAFF_DESIGNATION.DESIGNATIONS(staffId),
      payload,
      { params: orgParams(organizationId) },
    );
  },

  async updateDesignation(
    staffId: string,
    designationId: string,
    payload: CreateOrUpdateDesignationPayload,
    organizationId?: string | null,
  ): Promise<StaffDesignationItem> {
    return apiClient.patch<StaffDesignationItem>(
      API_ENDPOINTS.STAFF_DESIGNATION.DESIGNATION_BY_ID(staffId, designationId),
      payload,
      { params: orgParams(organizationId) },
    );
  },

  async setPrimaryDesignation(
    staffId: string,
    designationId: string,
    organizationId?: string | null,
  ): Promise<StaffDesignationItem> {
    return apiClient.patch<StaffDesignationItem>(
      API_ENDPOINTS.STAFF_DESIGNATION.SET_PRIMARY_DESIGNATION(staffId, designationId),
      undefined,
      { params: orgParams(organizationId) },
    );
  },

  async deleteDesignation(
    staffId: string,
    designationId: string,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.delete(
      API_ENDPOINTS.STAFF_DESIGNATION.DESIGNATION_BY_ID(staffId, designationId),
      { params: orgParams(organizationId) },
    );
  },

  // Task 6.2: Skills
  async fetchSkills(
    staffId: string,
    organizationId?: string | null,
  ): Promise<StaffSkillsResponse> {
    const res = await apiClient.get<StaffSkillsResponse>(
      API_ENDPOINTS.STAFF_DESIGNATION.SKILLS(staffId),
      { params: orgParams(organizationId) },
    );
    return {
      ...res,
      skills: Array.isArray(res?.skills) ? res.skills : [],
      totalSkills: res?.totalSkills ?? 0,
      verifiedCount: res?.verifiedCount ?? 0,
    };
  },

  async createSkill(
    staffId: string,
    payload: CreateSkillPayload,
    organizationId?: string | null,
  ): Promise<StaffSkillItem> {
    return apiClient.post<StaffSkillItem>(
      API_ENDPOINTS.STAFF_DESIGNATION.SKILLS(staffId),
      payload,
      { params: orgParams(organizationId) },
    );
  },

  async updateSkill(
    staffId: string,
    skillId: string,
    payload: UpdateSkillPayload,
    organizationId?: string | null,
  ): Promise<StaffSkillItem> {
    return apiClient.patch<StaffSkillItem>(
      API_ENDPOINTS.STAFF_DESIGNATION.SKILL_BY_ID(staffId, skillId),
      payload,
      { params: orgParams(organizationId) },
    );
  },

  async verifySkill(
    staffId: string,
    skillId: string,
    note?: string,
    organizationId?: string | null,
  ): Promise<StaffSkillItem> {
    return apiClient.post<StaffSkillItem>(
      API_ENDPOINTS.STAFF_DESIGNATION.VERIFY_SKILL(staffId, skillId),
      { note },
      { params: orgParams(organizationId) },
    );
  },

  async rejectSkill(
    staffId: string,
    skillId: string,
    reason?: string,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.post(
      API_ENDPOINTS.STAFF_DESIGNATION.REJECT_SKILL(staffId, skillId),
      { reason },
      { params: orgParams(organizationId) },
    );
  },

  async deleteSkill(
    staffId: string,
    skillId: string,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.delete(
      API_ENDPOINTS.STAFF_DESIGNATION.SKILL_BY_ID(staffId, skillId),
      { params: orgParams(organizationId) },
    );
  },

  // Task 6.3: Assigned Services & Catalog
  async fetchAssignedServices(
    staffId: string,
    organizationId?: string | null,
  ): Promise<StaffAssignedServicesResponse> {
    const res = await apiClient.get<StaffAssignedServicesResponse>(
      API_ENDPOINTS.STAFF_DESIGNATION.SERVICES(staffId),
      { params: orgParams(organizationId) },
    );
    return {
      ...res,
      assignments: Array.isArray(res?.assignments) ? res.assignments : [],
      totalAssigned: res?.totalAssigned ?? 0,
      activeCount: res?.activeCount ?? 0,
    };
  },

  async fetchAvailableCatalogServices(
    staffId: string,
    params: { search?: string; categoryId?: string; page?: number; limit?: number } = {},
    organizationId?: string | null,
  ): Promise<AvailableCatalogServicesResponse> {
    const raw = await apiClient.get<unknown>(
      API_ENDPOINTS.STAFF_DESIGNATION.AVAILABLE_SERVICES(staffId),
      {
        params: orgParams(organizationId, {
          search: params.search?.trim(),
          categoryId: params.categoryId,
          page: params.page ?? 1,
          limit: params.limit ?? 20,
        }),
      },
    );
    return normalizeCatalogResponse(raw);
  },

  async bulkAssignServices(
    staffId: string,
    payload: BulkAssignServicesPayload,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.post(
      API_ENDPOINTS.STAFF_DESIGNATION.BULK_ASSIGN_SERVICES(staffId),
      payload,
      { params: orgParams(organizationId) },
    );
  },

  async updateAssignedService(
    staffId: string,
    assignmentId: string,
    payload: UpdateServiceAssignmentPayload,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.patch(
      API_ENDPOINTS.STAFF_DESIGNATION.SERVICE_BY_ID(staffId, assignmentId),
      payload,
      { params: orgParams(organizationId) },
    );
  },

  async unassignService(
    staffId: string,
    assignmentId: string,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.delete(
      API_ENDPOINTS.STAFF_DESIGNATION.SERVICE_BY_ID(staffId, assignmentId),
      { params: orgParams(organizationId) },
    );
  },

  // Task 6.4: Branch Availability Exceptions
  async fetchBranchAvailability(
    staffId: string,
    staffServiceId?: string | null,
    organizationId?: string | null,
  ): Promise<StaffBranchAvailabilityResponse> {
    const res = await apiClient.get<StaffBranchAvailabilityResponse>(
      API_ENDPOINTS.STAFF_DESIGNATION.BRANCH_AVAILABILITY(staffId),
      { params: orgParams(organizationId, { staffServiceId }) },
    );
    return {
      ...res,
      assignedBranches: Array.isArray(res?.assignedBranches) ? res.assignedBranches : [],
      matrix: Array.isArray(res?.matrix) ? res.matrix : [],
    };
  },

  async setBranchOverride(
    staffId: string,
    staffServiceId: string,
    payload: SetBranchOverridePayload,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.post(
      API_ENDPOINTS.STAFF_DESIGNATION.BRANCH_OVERRIDES(staffId, staffServiceId),
      payload,
      { params: orgParams(organizationId) },
    );
  },

  async deleteBranchOverride(
    staffId: string,
    staffServiceId: string,
    branchId: string,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.delete(
      API_ENDPOINTS.STAFF_DESIGNATION.BRANCH_OVERRIDE_BY_BRANCH(
        staffId,
        staffServiceId,
        branchId,
      ),
      { params: orgParams(organizationId) },
    );
  },

  // Task 6.5: Commission Eligibility & Rate Overrides
  async fetchCommissionConfig(
    staffId: string,
    organizationId?: string | null,
  ): Promise<StaffCommissionConfigResponse> {
    const res = await apiClient.get<StaffCommissionConfigResponse>(
      API_ENDPOINTS.STAFF_DESIGNATION.COMMISSION(staffId),
      { params: orgParams(organizationId) },
    );
    return {
      ...res,
      isCommissionEligible: res?.isCommissionEligible ?? true,
      overrides: Array.isArray(res?.overrides) ? res.overrides : [],
      resolvedServices: Array.isArray(res?.resolvedServices) ? res.resolvedServices : [],
    };
  },

  async setCommissionEligibility(
    staffId: string,
    isCommissionEligible: boolean,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.patch(
      API_ENDPOINTS.STAFF_DESIGNATION.COMMISSION_ELIGIBILITY(staffId),
      { isCommissionEligible },
      { params: orgParams(organizationId) },
    );
  },

  async createCommissionOverride(
    staffId: string,
    payload: CreateOrUpdateCommissionOverridePayload,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.post(
      API_ENDPOINTS.STAFF_DESIGNATION.COMMISSION_OVERRIDES(staffId),
      payload,
      { params: orgParams(organizationId) },
    );
  },

  async updateCommissionOverride(
    staffId: string,
    overrideId: string,
    payload: Partial<CreateOrUpdateCommissionOverridePayload>,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.patch(
      API_ENDPOINTS.STAFF_DESIGNATION.COMMISSION_OVERRIDE_BY_ID(staffId, overrideId),
      payload,
      { params: orgParams(organizationId) },
    );
  },

  async deleteCommissionOverride(
    staffId: string,
    overrideId: string,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.delete(
      API_ENDPOINTS.STAFF_DESIGNATION.COMMISSION_OVERRIDE_BY_ID(staffId, overrideId),
      { params: orgParams(organizationId) },
    );
  },
};
