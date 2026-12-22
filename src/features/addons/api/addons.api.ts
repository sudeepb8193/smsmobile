import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type { LocalMediaFile } from '@/lib/media/mediaService';
import type {
  AddonBranchAvailabilityResponse,
  AddonCommissionEvalResponse,
  AddonCommissionResponse,
  AddonDetailRecord,
  AddonListQuery,
  AddonRecord,
  AddonServiceMappingInput,
  AddonServiceMappingsResponse,
  AddonStatus,
  AddonStockStatusResponse,
  CatalogProductSearchResponse,
  CatalogServiceItem,
  CreateAddonPayload,
  EvaluateAddonCommissionPayload,
  PaginatedAddonResponse,
  UpdateAddonBranchAvailabilityPayload,
  UpdateAddonCommissionPayload,
  UpdateAddonPayload,
} from '../types';

function toQueryString(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      qs.set(key, String(val));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function normalizePaginated<T>(
  raw: PaginatedAddonResponse<T>,
  page: number,
  limit: number,
): PaginatedAddonResponse<T> {
  const items = Array.isArray(raw?.items)
    ? raw.items
    : Array.isArray(raw?.data)
      ? raw.data
      : [];
  const total = raw?.total ?? raw?.meta?.total ?? items.length;
  const currentPage = raw?.page ?? raw?.meta?.page ?? page;
  const currentLimit = raw?.limit ?? raw?.meta?.limit ?? limit;
  const totalPages =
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
      hasNextPage: raw?.pagination?.hasNextPage ?? currentPage < totalPages,
      hasPreviousPage: raw?.pagination?.hasPreviousPage ?? currentPage > 1,
    },
  };
}

export const addonsApi = {
  // ---------------------------------------------------------------------------
  // Task 13.1 — Add-on Definition & Catalog Lookups
  // ---------------------------------------------------------------------------
  async listAddons(
    params: AddonListQuery = {},
  ): Promise<PaginatedAddonResponse<AddonRecord>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 10;
    const qs = toQueryString({ ...params, page, limit });
    const res = await apiClient.get<PaginatedAddonResponse<AddonRecord>>(
      `${API_ENDPOINTS.ADDONS.LIST_CREATE}${qs}`,
    );
    return normalizePaginated(res, page, limit);
  },

  async checkSlug(
    slug: string,
    excludeId?: string,
  ): Promise<{ slug: string; available: boolean }> {
    const qs = toQueryString({ slug, excludeId });
    return apiClient.get<{ slug: string; available: boolean }>(
      `${API_ENDPOINTS.ADDONS.CHECK_SLUG}${qs}`,
    );
  },

  async searchCatalogProducts(
    search = '',
  ): Promise<CatalogProductSearchResponse> {
    const qs = toQueryString({ search });
    return apiClient.get<CatalogProductSearchResponse>(
      `${API_ENDPOINTS.ADDONS.PRODUCTS_SEARCH}${qs}`,
    );
  },

  async searchCompatibleServices(
    search = '',
  ): Promise<CatalogServiceItem[]> {
    const qs = toQueryString({ search });
    const res = await apiClient.get<CatalogServiceItem[]>(
      `${API_ENDPOINTS.ADDONS.SERVICES_SEARCH}${qs}`,
    );
    return Array.isArray(res) ? res : [];
  },

  async getEligibleAddons(
    params: {
      serviceId: string;
      branchId?: string;
      onlineOnly?: boolean;
    },
  ): Promise<AddonRecord[]> {
    const qs = toQueryString(params);
    return apiClient.get<AddonRecord[]>(
      `${API_ENDPOINTS.ADDONS.ELIGIBLE}${qs}`,
    );
  },

  async getAddonById(id: string): Promise<AddonDetailRecord> {
    return apiClient.get<AddonDetailRecord>(API_ENDPOINTS.ADDONS.BY_ID(id));
  },

  async createAddon(payload: CreateAddonPayload): Promise<AddonDetailRecord> {
    return apiClient.post<AddonDetailRecord>(
      API_ENDPOINTS.ADDONS.LIST_CREATE,
      payload,
    );
  },

  async updateAddon(
    id: string,
    payload: UpdateAddonPayload,
  ): Promise<AddonDetailRecord> {
    return apiClient.put<AddonDetailRecord>(
      API_ENDPOINTS.ADDONS.BY_ID(id),
      payload,
    );
  },

  async updateAddonStatus(
    id: string,
    status: AddonStatus,
  ): Promise<AddonDetailRecord> {
    return apiClient.patch<AddonDetailRecord>(API_ENDPOINTS.ADDONS.STATUS(id), {
      status,
    });
  },

  async uploadAddonImage(
    id: string,
    file: LocalMediaFile,
  ): Promise<AddonDetailRecord> {
    const formData = new FormData();
    formData.append('file', file as unknown as Blob);
    return apiClient.post<AddonDetailRecord>(
      API_ENDPOINTS.ADDONS.IMAGE(id),
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
  },

  async deleteAddon(
    id: string,
  ): Promise<{ success?: boolean; message?: string }> {
    return apiClient.delete<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.ADDONS.BY_ID(id),
    );
  },

  // ---------------------------------------------------------------------------
  // Task 13.2 — Compatible Service Mapping
  // ---------------------------------------------------------------------------
  async getServiceMappings(
    id: string,
  ): Promise<AddonServiceMappingsResponse> {
    return apiClient.get<AddonServiceMappingsResponse>(
      API_ENDPOINTS.ADDONS.SERVICES(id),
    );
  },

  async addServiceMappings(
    id: string,
    mappings: AddonServiceMappingInput[],
  ): Promise<{ success?: boolean }> {
    return apiClient.post<{ success?: boolean }>(
      API_ENDPOINTS.ADDONS.SERVICES(id),
      { mappings },
    );
  },

  async updateServiceMappingRecommended(
    id: string,
    serviceId: string,
    isRecommended: boolean,
  ): Promise<{ success?: boolean }> {
    return apiClient.patch<{ success?: boolean }>(
      API_ENDPOINTS.ADDONS.SERVICE_BY_ID(id, serviceId),
      { isRecommended },
    );
  },

  async removeServiceMapping(
    id: string,
    serviceId: string,
  ): Promise<{ success?: boolean; message?: string }> {
    return apiClient.delete<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.ADDONS.SERVICE_BY_ID(id, serviceId),
    );
  },

  // ---------------------------------------------------------------------------
  // Task 13.3 — Branch Availability & Stock Synchronization
  // ---------------------------------------------------------------------------
  async getBranchAvailability(
    id: string,
  ): Promise<AddonBranchAvailabilityResponse> {
    return apiClient.get<AddonBranchAvailabilityResponse>(
      API_ENDPOINTS.ADDONS.BRANCH_AVAILABILITY(id),
    );
  },

  async updateBranchAvailability(
    id: string,
    payload: UpdateAddonBranchAvailabilityPayload,
  ): Promise<AddonBranchAvailabilityResponse> {
    return apiClient.put<AddonBranchAvailabilityResponse>(
      API_ENDPOINTS.ADDONS.BRANCH_AVAILABILITY(id),
      payload,
    );
  },

  async getStockStatus(id: string): Promise<AddonStockStatusResponse> {
    return apiClient.get<AddonStockStatusResponse>(
      API_ENDPOINTS.ADDONS.STOCK_STATUS(id),
    );
  },

  // ---------------------------------------------------------------------------
  // Task 13.4 — Independent Commission Configuration
  // ---------------------------------------------------------------------------
  async getCommission(id: string): Promise<AddonCommissionResponse> {
    return apiClient.get<AddonCommissionResponse>(
      API_ENDPOINTS.ADDONS.COMMISSION(id),
    );
  },

  async updateCommission(
    id: string,
    payload: UpdateAddonCommissionPayload,
  ): Promise<AddonCommissionResponse> {
    return apiClient.put<AddonCommissionResponse>(
      API_ENDPOINTS.ADDONS.COMMISSION(id),
      payload,
    );
  },

  async evaluateCommission(
    id: string,
    payload: EvaluateAddonCommissionPayload = {},
  ): Promise<AddonCommissionEvalResponse> {
    return apiClient.post<AddonCommissionEvalResponse>(
      API_ENDPOINTS.ADDONS.COMMISSION_EVALUATE(id),
      payload,
    );
  },
};
