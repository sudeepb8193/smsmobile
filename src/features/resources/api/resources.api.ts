import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  BranchResourcesAvailabilityResponse,
  BulkCreateResourcesPayload,
  CreateResourcePayload,
  MaintenanceMutationPayload,
  MaintenanceMutationResponse,
  PaginatedResourceResponse,
  ResourceBlockMutationPayload,
  ResourceBlockRecord,
  ResourceDetailRecord,
  ResourceMaintenanceLogRecord,
  ResourceOverviewResponse,
  ResourceRecord,
  ResourceStatus,
  ResourceStatusResponse,
  ResourceTypeDetailRecord,
  ResourceTypeFormPayload,
  ResourceTypeRecord,
  ResourceTypeStatus,
  UpdateResourcePayload,
} from '../types';

function buildQuery(
  params: Record<string, unknown> = {},
  organizationId?: string | null,
): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (
      val !== undefined &&
      val !== null &&
      val !== '' &&
      val !== 'all'
    ) {
      query.set(key, String(val));
    }
  });
  if (organizationId) {
    query.set('organizationId', organizationId);
  }
  const str = query.toString();
  return str ? `?${str}` : '';
}

function normalizePaginated<T>(
  raw: PaginatedResourceResponse<T>,
  page: number,
  limit: number,
): PaginatedResourceResponse<T> {
  const items = Array.isArray(raw?.items)
    ? raw.items
    : Array.isArray(raw?.data)
      ? raw.data
      : [];
  const total =
    raw?.pagination?.totalRecords ??
    raw?.total ??
    raw?.meta?.total ??
    items.length;
  const currentPage =
    raw?.pagination?.currentPage ?? raw?.page ?? raw?.meta?.page ?? page;
  const currentLimit =
    raw?.pagination?.pageSize ?? raw?.limit ?? raw?.meta?.limit ?? limit;
  const totalPages =
    raw?.pagination?.totalPages ??
    raw?.totalPages ??
    raw?.meta?.totalPages ??
    Math.max(1, Math.ceil(total / currentLimit));

  return {
    ...raw,
    items,
    total,
    page: currentPage,
    limit: currentLimit,
    totalPages,
    pagination: {
      currentPage,
      pageSize: currentLimit,
      totalRecords: total,
      totalPages,
      hasNextPage:
        raw?.pagination?.hasNextPage ?? currentPage < totalPages,
      hasPreviousPage:
        raw?.pagination?.hasPreviousPage ?? currentPage > 1,
    },
  };
}

export const resourcesApi = {
  // ===========================================================================
  // OVERVIEW & AVAILABILITY
  // ===========================================================================
  async fetchResourceOverview(
    params: { branchId?: string } = {},
    organizationId?: string | null,
  ): Promise<ResourceOverviewResponse> {
    const q = buildQuery(params, organizationId);
    return apiClient.get<ResourceOverviewResponse>(
      `${API_ENDPOINTS.RESOURCES.OVERVIEW}${q}`,
    );
  },

  async fetchBranchResourcesAvailability(
    params: {
      branchId: string;
      date: string;
      resourceTypeId?: string;
    },
    organizationId?: string | null,
  ): Promise<BranchResourcesAvailabilityResponse> {
    const q = buildQuery(params, organizationId);
    return apiClient.get<BranchResourcesAvailabilityResponse>(
      `${API_ENDPOINTS.RESOURCES.AVAILABILITY}${q}`,
    );
  },

  async fetchResourceAvailability(
    resourceId: string,
    params: Record<string, unknown> = {},
    organizationId?: string | null,
  ) {
    const q = buildQuery(params, organizationId);
    return apiClient.get(
      `${API_ENDPOINTS.RESOURCES.RESOURCE_AVAILABILITY(resourceId)}${q}`,
    );
  },

  // ===========================================================================
  // TASK 14.1 — RESOURCE TYPES
  // ===========================================================================
  async fetchResourceTypes(
    params: Record<string, unknown> = {},
    organizationId?: string | null,
  ): Promise<PaginatedResourceResponse<ResourceTypeRecord>> {
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 10);
    const q = buildQuery({ ...params, page, limit }, organizationId);
    const res = await apiClient.get<
      PaginatedResourceResponse<ResourceTypeRecord>
    >(`${API_ENDPOINTS.RESOURCES.TYPES}${q}`);
    return normalizePaginated(res, page, limit);
  },

  async fetchResourceTypeById(
    id: string,
    organizationId?: string | null,
  ): Promise<ResourceTypeDetailRecord> {
    const q = buildQuery({}, organizationId);
    return apiClient.get<ResourceTypeDetailRecord>(
      `${API_ENDPOINTS.RESOURCES.TYPE_BY_ID(id)}${q}`,
    );
  },

  async createResourceType(
    dto: ResourceTypeFormPayload,
    organizationId?: string | null,
  ): Promise<ResourceTypeRecord> {
    const q = buildQuery({}, organizationId);
    return apiClient.post<ResourceTypeRecord>(
      `${API_ENDPOINTS.RESOURCES.TYPES}${q}`,
      dto,
    );
  },

  async updateResourceType(
    id: string,
    dto: Partial<ResourceTypeFormPayload>,
    organizationId?: string | null,
  ): Promise<ResourceTypeRecord> {
    const q = buildQuery({}, organizationId);
    return apiClient.put<ResourceTypeRecord>(
      `${API_ENDPOINTS.RESOURCES.TYPE_BY_ID(id)}${q}`,
      dto,
    );
  },

  async updateResourceTypeStatus(
    id: string,
    status: ResourceTypeStatus,
    organizationId?: string | null,
  ): Promise<ResourceTypeRecord> {
    const q = buildQuery({}, organizationId);
    return apiClient.patch<ResourceTypeRecord>(
      `${API_ENDPOINTS.RESOURCES.TYPE_STATUS(id)}${q}`,
      { status },
    );
  },

  async deleteResourceType(
    id: string,
    organizationId?: string | null,
  ): Promise<{ success?: boolean; message?: string }> {
    const q = buildQuery({}, organizationId);
    return apiClient.delete<{ success?: boolean; message?: string }>(
      `${API_ENDPOINTS.RESOURCES.TYPE_BY_ID(id)}${q}`,
    );
  },

  // ===========================================================================
  // TASK 14.2 — RESOURCE INSTANCES & BRANCH ASSIGNMENT
  // ===========================================================================
  async fetchResources(
    params: Record<string, unknown> = {},
    organizationId?: string | null,
  ): Promise<PaginatedResourceResponse<ResourceRecord>> {
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 10);
    const q = buildQuery({ ...params, page, limit }, organizationId);
    const res = await apiClient.get<PaginatedResourceResponse<ResourceRecord>>(
      `${API_ENDPOINTS.RESOURCES.LIST_CREATE}${q}`,
    );
    return normalizePaginated(res, page, limit);
  },

  async fetchResourceById(
    id: string,
    organizationId?: string | null,
  ): Promise<ResourceDetailRecord> {
    const q = buildQuery({}, organizationId);
    return apiClient.get<ResourceDetailRecord>(
      `${API_ENDPOINTS.RESOURCES.BY_ID(id)}${q}`,
    );
  },

  async createResource(
    dto: CreateResourcePayload,
    organizationId?: string | null,
  ): Promise<ResourceRecord> {
    const q = buildQuery({}, organizationId);
    return apiClient.post<ResourceRecord>(
      `${API_ENDPOINTS.RESOURCES.LIST_CREATE}${q}`,
      dto,
    );
  },

  async bulkCreateResources(
    dto: BulkCreateResourcesPayload,
    organizationId?: string | null,
  ): Promise<{ count?: number; message?: string }> {
    const q = buildQuery({}, organizationId);
    return apiClient.post<{ count?: number; message?: string }>(
      `${API_ENDPOINTS.RESOURCES.BULK}${q}`,
      dto,
    );
  },

  async updateResource(
    id: string,
    dto: UpdateResourcePayload,
    organizationId?: string | null,
  ): Promise<ResourceRecord> {
    const q = buildQuery({}, organizationId);
    return apiClient.put<ResourceRecord>(
      `${API_ENDPOINTS.RESOURCES.BY_ID(id)}${q}`,
      dto,
    );
  },

  async updateResourceStatus(
    id: string,
    dto: { status: ResourceStatus },
    organizationId?: string | null,
  ): Promise<ResourceStatusResponse> {
    const q = buildQuery({}, organizationId);
    return apiClient.patch<ResourceStatusResponse>(
      `${API_ENDPOINTS.RESOURCES.STATUS(id)}${q}`,
      dto,
    );
  },

  async deleteResource(
    id: string,
    organizationId?: string | null,
  ): Promise<{ success?: boolean; message?: string }> {
    const q = buildQuery({}, organizationId);
    return apiClient.delete<{ success?: boolean; message?: string }>(
      `${API_ENDPOINTS.RESOURCES.BY_ID(id)}${q}`,
    );
  },

  // ===========================================================================
  // TASK 14.3 — RESOURCE BLOCKED TIME
  // ===========================================================================
  async fetchResourceBlocks(
    params: Record<string, unknown> = {},
    organizationId?: string | null,
  ): Promise<PaginatedResourceResponse<ResourceBlockRecord>> {
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 10);
    const q = buildQuery({ ...params, page, limit }, organizationId);
    const res = await apiClient.get<
      PaginatedResourceResponse<ResourceBlockRecord>
    >(`${API_ENDPOINTS.RESOURCES.BLOCKS}${q}`);
    return normalizePaginated(res, page, limit);
  },

  async checkResourceBlockConflicts(
    dto: Record<string, unknown>,
    organizationId?: string | null,
  ) {
    const q = buildQuery({}, organizationId);
    return apiClient.post(
      `${API_ENDPOINTS.RESOURCES.BLOCKS_CONFLICTS}${q}`,
      dto,
    );
  },

  async createResourceBlock(
    dto: ResourceBlockMutationPayload,
    organizationId?: string | null,
  ): Promise<ResourceBlockRecord> {
    const q = buildQuery({}, organizationId);
    return apiClient.post<ResourceBlockRecord>(
      `${API_ENDPOINTS.RESOURCES.BLOCKS}${q}`,
      dto,
    );
  },

  async bulkCreateResourceBlocks(
    dto: ResourceBlockMutationPayload,
    organizationId?: string | null,
  ): Promise<{ count?: number; message?: string }> {
    const q = buildQuery({}, organizationId);
    return apiClient.post<{ count?: number; message?: string }>(
      `${API_ENDPOINTS.RESOURCES.BLOCKS_BULK}${q}`,
      dto,
    );
  },

  async updateResourceBlock(
    id: string,
    dto: Partial<ResourceBlockMutationPayload>,
    organizationId?: string | null,
  ): Promise<ResourceBlockRecord> {
    const q = buildQuery({}, organizationId);
    return apiClient.put<ResourceBlockRecord>(
      `${API_ENDPOINTS.RESOURCES.BLOCK_BY_ID(id)}${q}`,
      dto,
    );
  },

  async cancelResourceBlock(
    id: string,
    organizationId?: string | null,
  ): Promise<{ success?: boolean; message?: string }> {
    const q = buildQuery({}, organizationId);
    return apiClient.delete<{ success?: boolean; message?: string }>(
      `${API_ENDPOINTS.RESOURCES.BLOCK_BY_ID(id)}${q}`,
    );
  },

  // ===========================================================================
  // TASK 14.4 — RESOURCE MAINTENANCE
  // ===========================================================================
  async fetchMaintenanceLogs(
    params: Record<string, unknown> = {},
    organizationId?: string | null,
  ): Promise<PaginatedResourceResponse<ResourceMaintenanceLogRecord>> {
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 10);
    const q = buildQuery({ ...params, page, limit }, organizationId);
    const res = await apiClient.get<
      PaginatedResourceResponse<ResourceMaintenanceLogRecord>
    >(`${API_ENDPOINTS.RESOURCES.MAINTENANCE}${q}`);
    return normalizePaginated(res, page, limit);
  },

  async fetchResourceMaintenanceHistory(
    resourceId: string,
    params: Record<string, unknown> = {},
    organizationId?: string | null,
  ): Promise<PaginatedResourceResponse<ResourceMaintenanceLogRecord>> {
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 10);
    const q = buildQuery({ ...params, page, limit }, organizationId);
    const res = await apiClient.get<
      PaginatedResourceResponse<ResourceMaintenanceLogRecord>
    >(`${API_ENDPOINTS.RESOURCES.RESOURCE_MAINTENANCE(resourceId)}${q}`);
    return normalizePaginated(res, page, limit);
  },

  async createMaintenanceLog(
    dto: MaintenanceMutationPayload,
    organizationId?: string | null,
  ): Promise<MaintenanceMutationResponse> {
    const q = buildQuery({}, organizationId);
    return apiClient.post<MaintenanceMutationResponse>(
      `${API_ENDPOINTS.RESOURCES.MAINTENANCE}${q}`,
      dto,
    );
  },

  async updateMaintenanceLog(
    id: string,
    dto: Partial<MaintenanceMutationPayload>,
    organizationId?: string | null,
  ): Promise<MaintenanceMutationResponse> {
    const q = buildQuery({}, organizationId);
    return apiClient.put<MaintenanceMutationResponse>(
      `${API_ENDPOINTS.RESOURCES.MAINTENANCE_BY_ID(id)}${q}`,
      dto,
    );
  },

  async updateMaintenanceStatus(
    id: string,
    dto: {
      status: string;
      endDate?: string | null;
      reactivateResource?: boolean;
    },
    organizationId?: string | null,
  ): Promise<MaintenanceMutationResponse> {
    const q = buildQuery({}, organizationId);
    return apiClient.patch<MaintenanceMutationResponse>(
      `${API_ENDPOINTS.RESOURCES.MAINTENANCE_STATUS(id)}${q}`,
      dto,
    );
  },
};
