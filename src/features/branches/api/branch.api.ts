import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { normalizeApiError } from '@/lib/api/errors';
import { uploadMedia } from '@/lib/media/mediaService';
import type {
  BranchBlockersResponse,
  BranchItem,
  BranchListFilters,
  BranchListResponse,
  CheckBranchCodeResponse,
  CopyBranchSettingsPayload,
  CopyBranchSettingsPreviewResponse,
  CreateBranchPayload,
  UpdateBranchPayload,
} from '../types';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function assertValidBranchId(branchId: string): string {
  const trimmed = branchId.trim();
  if (!UUID_REGEX.test(trimmed)) {
    throw normalizeApiError({
      statusCode: 400,
      code: 'INVALID_BRANCH_ID',
      message: 'Invalid branch identifier format.',
    });
  }
  return trimmed;
}

export const branchApi = {
  list(filters: BranchListFilters = {}): Promise<BranchListResponse> {
    const params: Record<string, string | number | boolean> = {
      page: filters.page ?? 1,
      limit: filters.limit ?? 10,
    };
    if (filters.organizationId) params.organizationId = filters.organizationId;
    if (filters.search?.trim()) params.search = filters.search.trim();
    if (filters.status && filters.status !== 'all') params.status = filters.status;
    if (filters.branchType && filters.branchType !== 'all') {
      params.branchType = filters.branchType;
    }
    if (filters.sortBy) params.sortBy = filters.sortBy;
    if (filters.sortOrder) params.sortOrder = filters.sortOrder;
    if (filters.includeDeleted) params.includeDeleted = true;

    return apiClient.get(API_ENDPOINTS.BRANCHES.LIST, { params });
  },

  getById(branchId: string): Promise<BranchItem> {
    const validId = assertValidBranchId(branchId);
    return apiClient.get(API_ENDPOINTS.BRANCHES.BY_ID(validId));
  },

  create(payload: CreateBranchPayload): Promise<BranchItem> {
    return apiClient.post(API_ENDPOINTS.BRANCHES.CREATE, payload);
  },

  update(branchId: string, payload: UpdateBranchPayload): Promise<BranchItem> {
    const validId = assertValidBranchId(branchId);
    return apiClient.put(API_ENDPOINTS.BRANCHES.BY_ID(validId), payload);
  },

  checkCode(code: string, organizationId?: string | null): Promise<CheckBranchCodeResponse> {
    const params: Record<string, string> = { code: code.trim().toUpperCase() };
    if (organizationId) params.organizationId = organizationId;
    return apiClient.get(API_ENDPOINTS.BRANCHES.CHECK_CODE, { params });
  },

  getBlockers(branchId: string): Promise<BranchBlockersResponse> {
    const validId = assertValidBranchId(branchId);
    return apiClient.get(API_ENDPOINTS.BRANCHES.BLOCKERS(validId));
  },

  remove(branchId: string): Promise<{ message?: string }> {
    const validId = assertValidBranchId(branchId);
    return apiClient.delete(API_ENDPOINTS.BRANCHES.BY_ID(validId));
  },

  copySettings(
    targetBranchId: string,
    payload: CopyBranchSettingsPayload,
  ): Promise<CopyBranchSettingsPreviewResponse> {
    const validId = assertValidBranchId(targetBranchId);
    return apiClient.post(API_ENDPOINTS.BRANCHES.COPY_SETTINGS(validId), payload);
  },

  uploadCoverImage(file: { uri: string; name: string; type: string }): Promise<{
    key: string;
    url: string;
    fileUrl: string;
  }> {
    return uploadMedia(file, 'branches');
  },
};
