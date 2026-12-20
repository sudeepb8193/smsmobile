import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  AddBranchAssignmentPayload,
  CreateDocumentPayload,
  CreateEmergencyContactPayload,
  CreateEmploymentChangePayload,
  CreateQualificationPayload,
  CreateStaffPayload,
  EmploymentStatus,
  StaffDirectoryFilters,
  StaffDirectoryResponse,
  StaffRecord,
  TransferHomeBranchPayload,
  UpdateMyProfilePayload,
  UpsertContactsPayload,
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
    Object.entries(extra).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params[key] = value;
      }
    });
  }
  return params;
}

function normalizeStaffList(raw: unknown): StaffDirectoryResponse {
  if (Array.isArray(raw)) {
    const items = raw as StaffRecord[];
    return { items, total: items.length, totalPages: 1 };
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const items =
      (Array.isArray(obj.items) ? obj.items : null) ??
      (Array.isArray(obj.data) ? obj.data : null) ??
      [];
    const pagination =
      (obj.pagination as StaffDirectoryResponse['pagination']) ??
      (obj.meta as StaffDirectoryResponse['pagination']);
    return {
      items: items as StaffRecord[],
      pagination,
      total:
        pagination?.totalRecords ??
        (typeof obj.total === 'number' ? obj.total : (items as StaffRecord[]).length),
      totalPages:
        pagination?.totalPages ??
        (typeof obj.totalPages === 'number' ? obj.totalPages : 1),
    };
  }
  return { items: [], total: 0, totalPages: 1 };
}

export const staffApi = {
  async fetchStaffList(filters: StaffDirectoryFilters = {}): Promise<StaffDirectoryResponse> {
    const raw = await apiClient.get<unknown>(API_ENDPOINTS.STAFF.LIST, {
      params: orgParams(filters.organizationId, {
        branchId: filters.branchId,
        search: filters.search?.trim(),
        employmentStatus:
          filters.employmentStatus && filters.employmentStatus !== 'all'
            ? filters.employmentStatus
            : undefined,
        designation: filters.designation,
        department: filters.department,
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
  ): Promise<StaffRecord> {
    return apiClient.get<StaffRecord>(API_ENDPOINTS.STAFF.BY_ID(staffId), {
      params: orgParams(organizationId),
    });
  },

  async fetchMyProfile(organizationId?: string | null): Promise<StaffRecord> {
    return apiClient.get<StaffRecord>(API_ENDPOINTS.STAFF.ME, {
      params: orgParams(organizationId),
    });
  },

  async updateMyProfile(
    payload: UpdateMyProfilePayload,
    organizationId?: string | null,
  ): Promise<StaffRecord> {
    return apiClient.patch<StaffRecord>(API_ENDPOINTS.STAFF.ME, payload, {
      params: orgParams(organizationId),
    });
  },

  async suggestEmployeeCode(
    prefix = 'EMP',
    organizationId?: string | null,
  ): Promise<{ employeeCode: string }> {
    return apiClient.get<{ employeeCode: string }>(API_ENDPOINTS.STAFF.SUGGEST_CODE, {
      params: orgParams(organizationId, { prefix }),
    });
  },

  async createStaff(
    payload: CreateStaffPayload,
    organizationId?: string | null,
  ): Promise<StaffRecord> {
    return apiClient.post<StaffRecord>(API_ENDPOINTS.STAFF.CREATE, payload, {
      params: orgParams(organizationId),
    });
  },

  async updateStaffStatus(
    staffId: string,
    status: EmploymentStatus,
    reason?: string,
    organizationId?: string | null,
  ): Promise<StaffRecord> {
    return apiClient.patch<StaffRecord>(
      API_ENDPOINTS.STAFF.STATUS(staffId),
      { status, reason },
      { params: orgParams(organizationId) },
    );
  },

  async linkUser(
    staffId: string,
    userId: string,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.post(
      API_ENDPOINTS.STAFF.LINK_USER(staffId),
      { userId },
      { params: orgParams(organizationId) },
    );
  },

  async unlinkUser(
    staffId: string,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.post(
      API_ENDPOINTS.STAFF.UNLINK_USER(staffId),
      undefined,
      { params: orgParams(organizationId) },
    );
  },

  async deleteStaff(
    staffId: string,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.delete(API_ENDPOINTS.STAFF.DELETE(staffId), {
      params: orgParams(organizationId),
    });
  },

  async upsertContacts(
    staffId: string,
    payload: UpsertContactsPayload,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.put(API_ENDPOINTS.STAFF.CONTACTS(staffId), payload, {
      params: orgParams(organizationId),
    });
  },

  async revealNationalId(
    staffId: string,
    organizationId?: string | null,
  ): Promise<{ nationalIdNumber?: string | null }> {
    return apiClient.post<{ nationalIdNumber?: string | null }>(
      API_ENDPOINTS.STAFF.REVEAL_NATIONAL_ID(staffId),
      undefined,
      { params: orgParams(organizationId) },
    );
  },

  async createEmergencyContact(
    staffId: string,
    payload: CreateEmergencyContactPayload,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.post(API_ENDPOINTS.STAFF.EMERGENCY_CONTACTS(staffId), payload, {
      params: orgParams(organizationId),
    });
  },

  async updateEmergencyContact(
    staffId: string,
    contactId: string,
    payload: Partial<CreateEmergencyContactPayload>,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.patch(
      API_ENDPOINTS.STAFF.EMERGENCY_CONTACT_BY_ID(staffId, contactId),
      payload,
      { params: orgParams(organizationId) },
    );
  },

  async deleteEmergencyContact(
    staffId: string,
    contactId: string,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.delete(
      API_ENDPOINTS.STAFF.EMERGENCY_CONTACT_BY_ID(staffId, contactId),
      { params: orgParams(organizationId) },
    );
  },

  async createEmploymentHistory(
    staffId: string,
    payload: CreateEmploymentChangePayload,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.post(API_ENDPOINTS.STAFF.EMPLOYMENT_HISTORY(staffId), payload, {
      params: orgParams(organizationId),
    });
  },

  async createQualification(
    staffId: string,
    payload: CreateQualificationPayload,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.post(API_ENDPOINTS.STAFF.QUALIFICATIONS(staffId), payload, {
      params: orgParams(organizationId),
    });
  },

  async deleteQualification(
    staffId: string,
    qualificationId: string,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.delete(
      API_ENDPOINTS.STAFF.QUALIFICATION_BY_ID(staffId, qualificationId),
      { params: orgParams(organizationId) },
    );
  },

  async createStaffDocument(
    staffId: string,
    payload: CreateDocumentPayload,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.post(API_ENDPOINTS.STAFF.DOCUMENTS(staffId), payload, {
      params: orgParams(organizationId),
    });
  },

  async deleteStaffDocument(
    staffId: string,
    documentId: string,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.delete(
      API_ENDPOINTS.STAFF.DOCUMENT_BY_ID(staffId, documentId),
      { params: orgParams(organizationId) },
    );
  },

  async addSecondaryBranch(
    staffId: string,
    payload: AddBranchAssignmentPayload,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.post(API_ENDPOINTS.STAFF.BRANCH_ASSIGNMENTS(staffId), payload, {
      params: orgParams(organizationId),
    });
  },

  async endSecondaryBranch(
    staffId: string,
    assignmentId: string,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.patch(
      API_ENDPOINTS.STAFF.END_BRANCH_ASSIGNMENT(staffId, assignmentId),
      undefined,
      { params: orgParams(organizationId) },
    );
  },

  async transferHomeBranch(
    staffId: string,
    payload: TransferHomeBranchPayload,
    organizationId?: string | null,
  ): Promise<unknown> {
    return apiClient.post(
      API_ENDPOINTS.STAFF.TRANSFER_HOME_BRANCH(staffId),
      payload,
      { params: orgParams(organizationId) },
    );
  },
};
