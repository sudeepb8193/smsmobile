import { assertValidOrganisationId } from '@/features/onboarding';
import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  CreateOrganisationRequestPayload,
  MarketplaceSettingResponse,
  SuperAdminOrganisationItem,
  SuperAdminOrganisationListFilters,
  SuperAdminOrganisationListResponse,
  UpdateOrganisationRequestPayload,
} from '../types';

export const superAdminOrganisationApi = {
  list(filters: SuperAdminOrganisationListFilters): Promise<SuperAdminOrganisationListResponse> {
    const params: Record<string, string | number> = {
      page: filters.page,
      limit: filters.limit,
    };
    if (filters.search.trim()) params.search = filters.search.trim();
    if (filters.status && filters.status !== 'all') params.status = filters.status;
    if (filters.plan && filters.plan !== 'all') params.plan = filters.plan;
    if (filters.operatingMode && filters.operatingMode !== 'all') {
      params.operatingMode = filters.operatingMode;
    }
    if (filters.sortBy) params.sortBy = filters.sortBy;
    if (filters.sortOrder) params.sortOrder = filters.sortOrder;

    return apiClient.get(API_ENDPOINTS.ORGANISATIONS.SUPER_ADMIN_LIST, { params });
  },

  getById(organisationId: string): Promise<SuperAdminOrganisationItem> {
    const validId = assertValidOrganisationId(organisationId);
    return apiClient.get(API_ENDPOINTS.ORGANISATIONS.SUPER_ADMIN_BY_ID(validId));
  },

  create(
    payload: CreateOrganisationRequestPayload,
  ): Promise<{ message?: string; organisation: SuperAdminOrganisationItem }> {
    return apiClient.post(API_ENDPOINTS.ORGANISATIONS.SUPER_ADMIN_CREATE, payload);
  },

  update(
    organisationId: string,
    payload: UpdateOrganisationRequestPayload,
  ): Promise<{ message?: string; organisation: SuperAdminOrganisationItem }> {
    const validId = assertValidOrganisationId(organisationId);
    return apiClient.put(API_ENDPOINTS.ORGANISATIONS.SUPER_ADMIN_BY_ID(validId), payload);
  },

  updateStatus(
    organisationId: string,
    status: 'active' | 'inactive' | 'suspended',
  ): Promise<{ message?: string; organisation: SuperAdminOrganisationItem }> {
    const validId = assertValidOrganisationId(organisationId);
    return apiClient.patch(API_ENDPOINTS.ORGANISATIONS.SUPER_ADMIN_STATUS(validId), { status });
  },

  remove(organisationId: string): Promise<{ message?: string }> {
    const validId = assertValidOrganisationId(organisationId);
    return apiClient.delete(API_ENDPOINTS.ORGANISATIONS.SUPER_ADMIN_BY_ID(validId));
  },

  getMarketplaceSetting(): Promise<MarketplaceSettingResponse> {
    return apiClient.get(API_ENDPOINTS.ORGANISATIONS.PLATFORM_MARKETPLACE);
  },

  updateMarketplaceSetting(
    enabled: boolean,
    reason?: string,
  ): Promise<MarketplaceSettingResponse> {
    return apiClient.patch(API_ENDPOINTS.ORGANISATIONS.PLATFORM_MARKETPLACE, {
      enabled,
      ...(reason?.trim() ? { reason: reason.trim() } : {}),
    });
  },
};
