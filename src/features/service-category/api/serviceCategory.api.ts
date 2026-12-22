import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  CategoryMediaItem,
  CategoryTreeQuery,
  CategoryTreeResponse,
  CheckSlugResult,
  CreateCategoryPayload,
  ReorderCategoryItem,
  ServiceCategoryRecord,
  UpdateBranchSettingsPayload,
  UpdateBranchSettingsResult,
  UpdateCategoryMediaPayload,
  UpdateCategoryPayload,
  UpdateCategoryStatusResult,
  UploadCategoryMediaJsonPayload,
} from '../types';

export interface OrgScopedOptions {
  organizationId?: string | null;
}

function withOrgParam(
  url: string,
  organizationId?: string | null,
): string {
  if (!organizationId) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}organizationId=${encodeURIComponent(organizationId)}`;
}

export const serviceCategoryApi = {
  async fetchCategoryTree(
    params: CategoryTreeQuery = {},
  ): Promise<CategoryTreeResponse> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 10;
    const query = new URLSearchParams();
    if (params.branchId) query.append('branchId', params.branchId);
    if (params.includeInactive !== false) {
      query.append('includeInactive', 'true');
    }
    if (params.status && params.status !== 'all') {
      query.append('status', params.status);
    }
    if (params.search?.trim()) {
      query.append('search', params.search.trim());
    }
    if (params.organizationId) {
      query.append('organizationId', params.organizationId);
    }
    query.append('page', String(page));
    query.append('limit', String(limit));

    const qs = query.toString();
    const url = `${API_ENDPOINTS.SERVICE_CATEGORIES.TREE}?${qs}`;

    const data = await apiClient.get<
      CategoryTreeResponse | ServiceCategoryRecord[]
    >(url);

    if (Array.isArray(data)) {
      return {
        items: data,
        meta: {
          total: data.length,
          page: 1,
          limit: data.length || limit,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
    }

    const items = Array.isArray(data?.items) ? data.items : [];
    const meta = data?.meta ?? {
      total: items.length,
      page,
      limit,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: page > 1,
    };

    return { items, meta };
  },

  async fetchCategoryById(
    id: string,
    opts: OrgScopedOptions = {},
  ): Promise<ServiceCategoryRecord> {
    return apiClient.get<ServiceCategoryRecord>(
      withOrgParam(API_ENDPOINTS.SERVICE_CATEGORIES.BY_ID(id), opts.organizationId),
    );
  },

  async checkSlugAvailability(params: {
    slug: string;
    excludeId?: string;
    organizationId?: string | null;
  }): Promise<CheckSlugResult> {
    const query = new URLSearchParams();
    query.append('slug', params.slug);
    if (params.excludeId) query.append('excludeId', params.excludeId);
    if (params.organizationId) {
      query.append('organizationId', params.organizationId);
    }

    return apiClient.get<CheckSlugResult>(
      `${API_ENDPOINTS.SERVICE_CATEGORIES.CHECK_SLUG}?${query.toString()}`,
    );
  },

  async createCategory(
    payload: CreateCategoryPayload,
    opts: OrgScopedOptions = {},
  ): Promise<ServiceCategoryRecord> {
    return apiClient.post<ServiceCategoryRecord>(
      withOrgParam(API_ENDPOINTS.SERVICE_CATEGORIES.LIST_CREATE, opts.organizationId),
      payload,
    );
  },

  async updateCategory(
    id: string,
    payload: UpdateCategoryPayload,
    opts: OrgScopedOptions = {},
  ): Promise<ServiceCategoryRecord> {
    return apiClient.patch<ServiceCategoryRecord>(
      withOrgParam(API_ENDPOINTS.SERVICE_CATEGORIES.BY_ID(id), opts.organizationId),
      payload,
    );
  },

  async updateCategoryStatus(
    id: string,
    status: 'active' | 'inactive',
    opts: OrgScopedOptions = {},
  ): Promise<UpdateCategoryStatusResult> {
    return apiClient.patch<UpdateCategoryStatusResult>(
      withOrgParam(API_ENDPOINTS.SERVICE_CATEGORIES.STATUS(id), opts.organizationId),
      { status },
    );
  },

  async deleteCategory(
    id: string,
    opts: OrgScopedOptions = {},
  ): Promise<{ success: boolean; message: string }> {
    return apiClient.delete<{ success: boolean; message: string }>(
      withOrgParam(API_ENDPOINTS.SERVICE_CATEGORIES.BY_ID(id), opts.organizationId),
    );
  },

  async reorderCategories(
    items: ReorderCategoryItem[],
    opts: OrgScopedOptions = {},
  ): Promise<{ success: boolean; message?: string; updatedCount?: number }> {
    return apiClient.patch<{ success: boolean; message?: string; updatedCount?: number }>(
      withOrgParam(API_ENDPOINTS.SERVICE_CATEGORIES.REORDER, opts.organizationId),
      { items },
    );
  },

  async fetchBranchSettings(
    categoryId: string,
    branchId: string,
    opts: OrgScopedOptions = {},
  ) {
    return apiClient.get(
      withOrgParam(
        API_ENDPOINTS.SERVICE_CATEGORIES.BRANCH_SETTINGS(categoryId, branchId),
        opts.organizationId,
      ),
    );
  },

  async updateBranchSettings(
    categoryId: string,
    branchId: string,
    payload: UpdateBranchSettingsPayload,
    opts: OrgScopedOptions = {},
  ): Promise<UpdateBranchSettingsResult> {
    return apiClient.put<UpdateBranchSettingsResult>(
      withOrgParam(
        API_ENDPOINTS.SERVICE_CATEGORIES.BRANCH_SETTINGS(categoryId, branchId),
        opts.organizationId,
      ),
      payload,
    );
  },

  async uploadCategoryMedia(
    categoryId: string,
    payload: FormData | UploadCategoryMediaJsonPayload,
    opts: OrgScopedOptions = {},
  ): Promise<CategoryMediaItem> {
    const url = withOrgParam(
      API_ENDPOINTS.SERVICE_CATEGORIES.MEDIA(categoryId),
      opts.organizationId,
    );
    const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;
    if (isFormData) {
      return apiClient.post<CategoryMediaItem>(url, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
        transformRequest: (data) => data,
      });
    }
    return apiClient.post<CategoryMediaItem>(url, payload);
  },

  async updateCategoryMedia(
    categoryId: string,
    mediaId: string,
    payload: UpdateCategoryMediaPayload,
    opts: OrgScopedOptions = {},
  ): Promise<CategoryMediaItem> {
    return apiClient.patch<CategoryMediaItem>(
      withOrgParam(
        API_ENDPOINTS.SERVICE_CATEGORIES.MEDIA_BY_ID(categoryId, mediaId),
        opts.organizationId,
      ),
      payload,
    );
  },

  async deleteCategoryMedia(
    categoryId: string,
    mediaId: string,
    opts: OrgScopedOptions = {},
  ): Promise<{ success: boolean; message: string }> {
    return apiClient.delete<{ success: boolean; message: string }>(
      withOrgParam(
        API_ENDPOINTS.SERVICE_CATEGORIES.MEDIA_BY_ID(categoryId, mediaId),
        opts.organizationId,
      ),
    );
  },
};
