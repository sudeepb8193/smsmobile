import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  AddRequiredProductPayload,
  AddRequiredResourcePayload,
  BranchAvailabilityResponse,
  BranchPricingOverride,
  BranchPricingResponse,
  BulkPriceAdjustmentPayload,
  BulkPriceAdjustmentResponse,
  CommissionDefaultsResponse,
  CreateBranchPricingPayload,
  CreateServicePayload,
  RequiredProductItem,
  RequiredProductsResponse,
  RequiredResourceItem,
  RequiredResourcesResponse,
  ResourceTypeOption,
  ServiceListQuery,
  ServiceListResponse,
  ServiceMediaItem,
  ServiceRecord,
  ServiceSlugCheckResult,
  ServiceStatus,
  UpdateBranchAvailabilityPayload,
  UpdateBranchAvailabilityResponse,
  UpdateBranchPricingPayload,
  UpdateCommissionDefaultsPayload,
  UpdateCommissionDefaultsResponse,
  UpdateRequiredProductPayload,
  UpdateRequiredResourcePayload,
  UpdateServiceMediaPayload,
  UpdateServicePayload,
  UploadServiceMediaJsonPayload,
} from '../types';

export interface OrgScopedOptions {
  organizationId?: string | null;
}

function withOrgParam(url: string, organizationId?: string | null): string {
  if (!organizationId) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}organizationId=${encodeURIComponent(organizationId)}`;
}

export const servicesApi = {
  // ---------------------------------------------------------------------------
  // CORE SERVICES
  // ---------------------------------------------------------------------------

  async fetchServices(
    params: ServiceListQuery = {},
    organizationId?: string | null,
  ): Promise<ServiceListResponse> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 10;
    const query = new URLSearchParams();

    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.categoryId) query.set('categoryId', params.categoryId);
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.status) query.set('status', params.status);
    if (params.onlineBookingEnabled !== undefined) {
      query.set('onlineBookingEnabled', String(params.onlineBookingEnabled));
    }
    if (params.sortBy) query.set('sortBy', params.sortBy);
    if (params.sortOrder) query.set('sortOrder', params.sortOrder);
    query.set('page', String(page));
    query.set('limit', String(limit));

    const effectiveOrg = organizationId ?? params.organizationId;
    if (effectiveOrg) query.set('organizationId', effectiveOrg);

    const qs = query.toString();
    const res = await apiClient.get<ServiceListResponse>(
      `${API_ENDPOINTS.SERVICES.LIST_CREATE}${qs ? `?${qs}` : ''}`,
    );

    const items = Array.isArray(res?.items) ? res.items : [];
    const total = res?.pagination?.total ?? items.length;
    const totalPages =
      res?.pagination?.totalPages ?? (Math.ceil(total / limit) || 1);

    return {
      items,
      pagination: {
        total,
        page: res?.pagination?.page ?? page,
        limit: res?.pagination?.limit ?? limit,
        totalPages,
        hasNextPage:
          res?.pagination?.hasNextPage ?? page < totalPages,
        hasPrevPage: res?.pagination?.hasPrevPage ?? page > 1,
      },
    };
  },

  async checkSlugAvailability(
    slug: string,
    excludeId?: string,
    organizationId?: string | null,
  ): Promise<ServiceSlugCheckResult> {
    const query = new URLSearchParams({ slug });
    if (excludeId) query.set('excludeId', excludeId);
    if (organizationId) query.set('organizationId', organizationId);

    return apiClient.get<ServiceSlugCheckResult>(
      `${API_ENDPOINTS.SERVICES.CHECK_SLUG}?${query.toString()}`,
    );
  },

  async fetchServiceById(
    id: string,
    organizationId?: string | null,
    branchId?: string | null,
  ): Promise<ServiceRecord> {
    const query = new URLSearchParams();
    if (organizationId) query.set('organizationId', organizationId);
    if (branchId) query.set('branchId', branchId);
    const qs = query.toString();
    return apiClient.get<ServiceRecord>(
      `${API_ENDPOINTS.SERVICES.BY_ID(id)}${qs ? `?${qs}` : ''}`,
    );
  },

  async createService(
    dto: CreateServicePayload,
    opts: OrgScopedOptions = {},
  ): Promise<ServiceRecord> {
    return apiClient.post<ServiceRecord>(
      withOrgParam(API_ENDPOINTS.SERVICES.LIST_CREATE, opts.organizationId),
      dto,
    );
  },

  async updateService(
    id: string,
    dto: UpdateServicePayload,
    opts: OrgScopedOptions = {},
  ): Promise<ServiceRecord> {
    return apiClient.put<ServiceRecord>(
      withOrgParam(API_ENDPOINTS.SERVICES.BY_ID(id), opts.organizationId),
      dto,
    );
  },

  async quickEditPrice(
    id: string,
    price: number,
    opts: OrgScopedOptions = {},
  ): Promise<ServiceRecord> {
    return apiClient.patch<ServiceRecord>(
      withOrgParam(API_ENDPOINTS.SERVICES.QUICK_PRICE(id), opts.organizationId),
      { basePriceAmount: Number(price) },
    );
  },

  async quickEditStatus(
    id: string,
    status: ServiceStatus,
    opts: OrgScopedOptions = {},
  ): Promise<ServiceRecord> {
    return apiClient.patch<ServiceRecord>(
      withOrgParam(API_ENDPOINTS.SERVICES.QUICK_STATUS(id), opts.organizationId),
      { status },
    );
  },

  async deleteService(
    id: string,
    opts: OrgScopedOptions = {},
  ): Promise<{ success: boolean; message: string }> {
    return apiClient.delete<{ success: boolean; message: string }>(
      withOrgParam(API_ENDPOINTS.SERVICES.BY_ID(id), opts.organizationId),
    );
  },

  // ---------------------------------------------------------------------------
  // PRICING & BRANCH OVERRIDES
  // ---------------------------------------------------------------------------

  async fetchBranchPricing(
    serviceId: string,
    opts: OrgScopedOptions = {},
  ): Promise<BranchPricingResponse> {
    return apiClient.get<BranchPricingResponse>(
      withOrgParam(API_ENDPOINTS.SERVICES.PRICING(serviceId), opts.organizationId),
    );
  },

  async createBranchPricing(
    serviceId: string,
    dto: CreateBranchPricingPayload,
    opts: OrgScopedOptions = {},
  ): Promise<BranchPricingOverride> {
    return apiClient.post<BranchPricingOverride>(
      withOrgParam(API_ENDPOINTS.SERVICES.PRICING(serviceId), opts.organizationId),
      dto,
    );
  },

  async updateBranchPricing(
    serviceId: string,
    overrideId: string,
    dto: UpdateBranchPricingPayload,
    opts: OrgScopedOptions = {},
  ): Promise<BranchPricingOverride> {
    return apiClient.put<BranchPricingOverride>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.PRICING_BY_ID(serviceId, overrideId),
        opts.organizationId,
      ),
      dto,
    );
  },

  async deleteBranchPricing(
    serviceId: string,
    overrideId: string,
    opts: OrgScopedOptions = {},
  ): Promise<{ success: boolean; message: string }> {
    return apiClient.delete<{ success: boolean; message: string }>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.PRICING_BY_ID(serviceId, overrideId),
        opts.organizationId,
      ),
    );
  },

  async bulkAdjustPrices(
    dto: BulkPriceAdjustmentPayload,
    opts: OrgScopedOptions = {},
  ): Promise<BulkPriceAdjustmentResponse> {
    return apiClient.post<BulkPriceAdjustmentResponse>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.BULK_PRICE_ADJUSTMENT,
        opts.organizationId,
      ),
      dto,
    );
  },

  // ---------------------------------------------------------------------------
  // MEDIA
  // ---------------------------------------------------------------------------

  async uploadServiceMedia(
    serviceId: string,
    payload: FormData | UploadServiceMediaJsonPayload,
    opts: OrgScopedOptions = {},
  ): Promise<ServiceMediaItem> {
    const url = withOrgParam(
      API_ENDPOINTS.SERVICES.MEDIA(serviceId),
      opts.organizationId,
    );
    const isFormData =
      typeof FormData !== 'undefined' && payload instanceof FormData;
    if (isFormData) {
      return apiClient.post<ServiceMediaItem>(url, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
        transformRequest: (data) => data,
      });
    }
    return apiClient.post<ServiceMediaItem>(url, payload);
  },

  async updateServiceMedia(
    serviceId: string,
    mediaId: string,
    dto: UpdateServiceMediaPayload,
    opts: OrgScopedOptions = {},
  ): Promise<ServiceMediaItem> {
    return apiClient.patch<ServiceMediaItem>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.MEDIA_BY_ID(serviceId, mediaId),
        opts.organizationId,
      ),
      dto,
    );
  },

  async deleteServiceMedia(
    serviceId: string,
    mediaId: string,
    opts: OrgScopedOptions = {},
  ): Promise<{ success: boolean; message: string }> {
    return apiClient.delete<{ success: boolean; message: string }>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.MEDIA_BY_ID(serviceId, mediaId),
        opts.organizationId,
      ),
    );
  },

  async reorderGallery(
    serviceId: string,
    mediaIds: string[],
    opts: OrgScopedOptions = {},
  ): Promise<{ success: boolean; message: string }> {
    return apiClient.patch<{ success: boolean; message: string }>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.MEDIA_REORDER(serviceId),
        opts.organizationId,
      ),
      { mediaIds },
    );
  },

  // ---------------------------------------------------------------------------
  // BRANCH AVAILABILITY
  // ---------------------------------------------------------------------------

  async fetchBranchAvailability(
    serviceId: string,
    opts: OrgScopedOptions = {},
  ): Promise<BranchAvailabilityResponse> {
    return apiClient.get<BranchAvailabilityResponse>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.BRANCH_AVAILABILITY(serviceId),
        opts.organizationId,
      ),
    );
  },

  async updateBranchAvailability(
    serviceId: string,
    dto: UpdateBranchAvailabilityPayload,
    opts: OrgScopedOptions = {},
  ): Promise<UpdateBranchAvailabilityResponse> {
    return apiClient.put<UpdateBranchAvailabilityResponse>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.BRANCH_AVAILABILITY(serviceId),
        opts.organizationId,
      ),
      dto,
    );
  },

  // ---------------------------------------------------------------------------
  // COMMISSION CONFIGURATION
  // ---------------------------------------------------------------------------

  async fetchCommissionDefaults(
    serviceId: string,
    opts: OrgScopedOptions = {},
  ): Promise<CommissionDefaultsResponse> {
    return apiClient.get<CommissionDefaultsResponse>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.COMMISSION(serviceId),
        opts.organizationId,
      ),
    );
  },

  async updateCommissionDefaults(
    serviceId: string,
    dto: UpdateCommissionDefaultsPayload,
    opts: OrgScopedOptions = {},
  ): Promise<UpdateCommissionDefaultsResponse> {
    return apiClient.put<UpdateCommissionDefaultsResponse>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.COMMISSION(serviceId),
        opts.organizationId,
      ),
      dto,
    );
  },

  // ---------------------------------------------------------------------------
  // REQUIRED PRODUCTS (BOM)
  // ---------------------------------------------------------------------------

  async fetchRequiredProducts(
    serviceId: string,
    opts: OrgScopedOptions = {},
  ): Promise<RequiredProductsResponse> {
    return apiClient.get<RequiredProductsResponse>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.REQUIRED_PRODUCTS(serviceId),
        opts.organizationId,
      ),
    );
  },

  async addRequiredProduct(
    serviceId: string,
    dto: AddRequiredProductPayload,
    opts: OrgScopedOptions = {},
  ): Promise<RequiredProductItem> {
    return apiClient.post<RequiredProductItem>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.REQUIRED_PRODUCTS(serviceId),
        opts.organizationId,
      ),
      dto,
    );
  },

  async updateRequiredProduct(
    serviceId: string,
    mappingId: string,
    dto: UpdateRequiredProductPayload,
    opts: OrgScopedOptions = {},
  ): Promise<RequiredProductItem> {
    return apiClient.put<RequiredProductItem>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.REQUIRED_PRODUCT_BY_ID(serviceId, mappingId),
        opts.organizationId,
      ),
      dto,
    );
  },

  async deleteRequiredProduct(
    serviceId: string,
    mappingId: string,
    opts: OrgScopedOptions = {},
  ): Promise<{ success: boolean; message: string }> {
    return apiClient.delete<{ success: boolean; message: string }>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.REQUIRED_PRODUCT_BY_ID(serviceId, mappingId),
        opts.organizationId,
      ),
    );
  },

  // ---------------------------------------------------------------------------
  // REQUIRED RESOURCES & ACTIVE RESOURCE TYPES
  // ---------------------------------------------------------------------------

  async fetchResourceTypes(
    params: { status?: string; limit?: number } = {},
    organizationId?: string | null,
  ): Promise<{ items: ResourceTypeOption[] }> {
    const query = new URLSearchParams();
    if (params.status) query.set('status', params.status);
    if (params.limit) query.set('limit', String(params.limit));
    if (organizationId) query.set('organizationId', organizationId);
    const qs = query.toString();
    const res = await apiClient.get<{ items?: ResourceTypeOption[] } | ResourceTypeOption[]>(
      `${API_ENDPOINTS.RESOURCES.TYPES}${qs ? `?${qs}` : ''}`,
    );
    if (Array.isArray(res)) {
      return { items: res };
    }
    return { items: Array.isArray(res?.items) ? res.items : [] };
  },

  async fetchRequiredResources(
    serviceId: string,
    opts: OrgScopedOptions = {},
  ): Promise<RequiredResourcesResponse> {
    return apiClient.get<RequiredResourcesResponse>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.REQUIRED_RESOURCES(serviceId),
        opts.organizationId,
      ),
    );
  },

  async addRequiredResource(
    serviceId: string,
    dto: AddRequiredResourcePayload,
    opts: OrgScopedOptions = {},
  ): Promise<RequiredResourceItem> {
    return apiClient.post<RequiredResourceItem>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.REQUIRED_RESOURCES(serviceId),
        opts.organizationId,
      ),
      dto,
    );
  },

  async updateRequiredResource(
    serviceId: string,
    mappingId: string,
    dto: UpdateRequiredResourcePayload,
    opts: OrgScopedOptions = {},
  ): Promise<RequiredResourceItem> {
    return apiClient.put<RequiredResourceItem>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.REQUIRED_RESOURCE_BY_ID(serviceId, mappingId),
        opts.organizationId,
      ),
      dto,
    );
  },

  async deleteRequiredResource(
    serviceId: string,
    mappingId: string,
    opts: OrgScopedOptions = {},
  ): Promise<{ success: boolean; message: string }> {
    return apiClient.delete<{ success: boolean; message: string }>(
      withOrgParam(
        API_ENDPOINTS.SERVICES.REQUIRED_RESOURCE_BY_ID(serviceId, mappingId),
        opts.organizationId,
      ),
    );
  },
};
