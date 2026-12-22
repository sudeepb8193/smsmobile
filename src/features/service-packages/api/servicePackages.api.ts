import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  CancelPurchasePayload,
  CancellationPreviewResponse,
  CreatePackageItemPayload,
  CreateServicePackagePayload,
  CustomerLinkInitiateResponse,
  CustomerPortalPackagesResponse,
  PackageLookupBranch,
  PackageLookupCustomer,
  PackageLookupService,
  PackageLookupStaff,
  PackagePurchaseDetailRecord,
  PackagePurchaseRecord,
  PackageStatus,
  PaginatedPackageResponse,
  RedeemPackagePayload,
  SellPackagePayload,
  ServicePackageDetailRecord,
  ServicePackageListQuery,
  ServicePackageRecord,
  UpdateServicePackagePayload,
} from '../types';

function toQueryString(params: Record<string, unknown>): string {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== '' && v !== undefined && v !== null) {
      query.set(k, String(v));
    }
  }
  const str = query.toString();
  return str ? `?${str}` : '';
}

function normalizePaginated<T>(
  raw: PaginatedPackageResponse<T>,
  page: number,
  limit: number,
): PaginatedPackageResponse<T> {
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
      hasNextPage:
        raw?.pagination?.hasNextPage ?? currentPage < totalPages,
      hasPreviousPage:
        raw?.pagination?.hasPreviousPage ?? currentPage > 1,
    },
  };
}

export const servicePackagesApi = {
  // ---------------------------------------------------------------------------
  // Catalog CRUD & Media
  // ---------------------------------------------------------------------------
  async listPackages(
    params: ServicePackageListQuery = {},
  ): Promise<PaginatedPackageResponse<ServicePackageRecord>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 10;
    const qs = toQueryString({ ...params, page, limit });
    const res = await apiClient.get<
      PaginatedPackageResponse<ServicePackageRecord>
    >(`${API_ENDPOINTS.SERVICE_PACKAGES.LIST_CREATE}${qs}`);
    return normalizePaginated(res, page, limit);
  },

  async checkSlug(
    slug: string,
    excludeId?: string,
  ): Promise<{ available: boolean; slug?: string }> {
    const qs = toQueryString({ slug, excludeId });
    return apiClient.get<{ available: boolean; slug?: string }>(
      `${API_ENDPOINTS.SERVICE_PACKAGES.CHECK_SLUG}${qs}`,
    );
  },

  async getPackageDetail(id: string): Promise<ServicePackageDetailRecord> {
    return apiClient.get<ServicePackageDetailRecord>(
      API_ENDPOINTS.SERVICE_PACKAGES.BY_ID(id),
    );
  },

  async createPackage(
    payload: CreateServicePackagePayload,
  ): Promise<ServicePackageRecord> {
    return apiClient.post<ServicePackageRecord>(
      API_ENDPOINTS.SERVICE_PACKAGES.LIST_CREATE,
      payload,
    );
  },

  async updatePackage(
    id: string,
    payload: UpdateServicePackagePayload,
  ): Promise<ServicePackageRecord> {
    return apiClient.patch<ServicePackageRecord>(
      API_ENDPOINTS.SERVICE_PACKAGES.BY_ID(id),
      payload,
    );
  },

  async updatePackageStatus(
    id: string,
    status: PackageStatus,
  ): Promise<ServicePackageRecord> {
    return apiClient.patch<ServicePackageRecord>(
      API_ENDPOINTS.SERVICE_PACKAGES.STATUS(id),
      { status },
    );
  },

  async uploadPackageMedia(
    id: string,
    file: FormData,
  ): Promise<{ imageUrl?: string; url?: string }> {
    return apiClient.post<{ imageUrl?: string; url?: string }>(
      API_ENDPOINTS.SERVICE_PACKAGES.MEDIA(id),
      file,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        transformRequest: (data) => data,
      },
    );
  },

  async deletePackage(
    id: string,
  ): Promise<{ success?: boolean; message?: string }> {
    return apiClient.delete<{ success?: boolean; message?: string }>(
      API_ENDPOINTS.SERVICE_PACKAGES.BY_ID(id),
    );
  },

  // ---------------------------------------------------------------------------
  // Package Service Composition
  // ---------------------------------------------------------------------------
  async getComposition(id: string) {
    return apiClient.get(API_ENDPOINTS.SERVICE_PACKAGES.COMPOSITION(id));
  },

  async replaceComposition(
    id: string,
    items: CreatePackageItemPayload[],
  ) {
    return apiClient.put(API_ENDPOINTS.SERVICE_PACKAGES.COMPOSITION(id), {
      items,
    });
  },

  async addItem(id: string, item: CreatePackageItemPayload) {
    return apiClient.post(API_ENDPOINTS.SERVICE_PACKAGES.ITEMS(id), item);
  },

  async updateItem(
    id: string,
    itemId: string,
    quantityIncluded: number | null,
  ) {
    return apiClient.patch(
      API_ENDPOINTS.SERVICE_PACKAGES.ITEM_BY_ID(id, itemId),
      { quantityIncluded },
    );
  },

  async removeItem(id: string, itemId: string) {
    return apiClient.delete(
      API_ENDPOINTS.SERVICE_PACKAGES.ITEM_BY_ID(id, itemId),
    );
  },

  // ---------------------------------------------------------------------------
  // Branch Availability
  // ---------------------------------------------------------------------------
  async getBranchAvailability(id: string): Promise<{
    availableEverywhere: boolean;
    branches: {
      branchId: string;
      branchName: string;
      isAvailable: boolean;
    }[];
  }> {
    return apiClient.get(
      API_ENDPOINTS.SERVICE_PACKAGES.BRANCH_AVAILABILITY(id),
    );
  },

  async updateBranchAvailability(
    id: string,
    payload: {
      availableEverywhere?: boolean;
      branches?: { branchId: string; isAvailable: boolean }[];
    },
  ) {
    return apiClient.put(
      API_ENDPOINTS.SERVICE_PACKAGES.BRANCH_AVAILABILITY(id),
      payload,
    );
  },

  // ---------------------------------------------------------------------------
  // Purchases, Redemption, Reversal & Cancellation
  // ---------------------------------------------------------------------------
  async sellPackage(
    id: string,
    payload: SellPackagePayload,
  ): Promise<PackagePurchaseRecord> {
    return apiClient.post<PackagePurchaseRecord>(
      API_ENDPOINTS.SERVICE_PACKAGES.SELL(id),
      payload,
    );
  },

  async listPurchases(
    params: Record<string, unknown> = {},
  ): Promise<PaginatedPackageResponse<PackagePurchaseRecord>> {
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 10);
    const qs = toQueryString({ ...params, page, limit });
    const res = await apiClient.get<
      PaginatedPackageResponse<PackagePurchaseRecord>
    >(`${API_ENDPOINTS.SERVICE_PACKAGES.PURCHASES}${qs}`);
    return normalizePaginated(res, page, limit);
  },

  async listCustomerPurchases(
    customerId: string,
    params: Record<string, unknown> = {},
  ): Promise<PaginatedPackageResponse<PackagePurchaseRecord>> {
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 20);
    const qs = toQueryString({ ...params, page, limit });
    const res = await apiClient.get<
      PaginatedPackageResponse<PackagePurchaseRecord>
    >(`${API_ENDPOINTS.SERVICE_PACKAGES.CUSTOMER_PURCHASES(customerId)}${qs}`);
    return normalizePaginated(res, page, limit);
  },

  async getPurchaseDetail(
    purchaseId: string,
  ): Promise<PackagePurchaseDetailRecord> {
    return apiClient.get<PackagePurchaseDetailRecord>(
      API_ENDPOINTS.SERVICE_PACKAGES.PURCHASE_BY_ID(purchaseId),
    );
  },

  async getCancellationPreview(
    purchaseId: string,
  ): Promise<CancellationPreviewResponse> {
    return apiClient.get<CancellationPreviewResponse>(
      API_ENDPOINTS.SERVICE_PACKAGES.PURCHASE_CANCELLATION_PREVIEW(purchaseId),
    );
  },

  async cancelPurchase(purchaseId: string, payload: CancelPurchasePayload) {
    return apiClient.post(
      API_ENDPOINTS.SERVICE_PACKAGES.PURCHASE_CANCEL(purchaseId),
      payload,
    );
  },

  async redeemPackage(
    purchaseId: string,
    payload: RedeemPackagePayload,
  ): Promise<{ idempotentReplay?: boolean }> {
    return apiClient.post<{ idempotentReplay?: boolean }>(
      API_ENDPOINTS.SERVICE_PACKAGES.PURCHASE_REDEEM(purchaseId),
      payload,
    );
  },

  async reverseRedemption(
    purchaseId: string,
    usageLogId: string,
    reason: string,
  ) {
    return apiClient.post(
      API_ENDPOINTS.SERVICE_PACKAGES.PURCHASE_REVERSE_LOG(
        purchaseId,
        usageLogId,
      ),
      { reason },
    );
  },

  async getEligiblePackages(
    customerId: string,
    serviceId: string,
    branchId?: string,
  ) {
    const qs = toQueryString({ serviceId, branchId });
    return apiClient.get(
      `${API_ENDPOINTS.SERVICE_PACKAGES.CUSTOMER_ELIGIBLE(customerId)}${qs}`,
    );
  },

  // ---------------------------------------------------------------------------
  // Expiry Alerts, Analytics & Lookups
  // ---------------------------------------------------------------------------
  async getExpiringPurchases(
    params: Record<string, unknown> = {},
  ): Promise<PaginatedPackageResponse<PackagePurchaseRecord>> {
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 10);
    const qs = toQueryString({ ...params, page, limit });
    const res = await apiClient.get<
      PaginatedPackageResponse<PackagePurchaseRecord>
    >(`${API_ENDPOINTS.SERVICE_PACKAGES.PURCHASES_EXPIRING}${qs}`);
    return normalizePaginated(res, page, limit);
  },

  async reconcileExpiredPurchases(): Promise<{ expiredCount?: number }> {
    return apiClient.post<{ expiredCount?: number }>(
      API_ENDPOINTS.SERVICE_PACKAGES.PURCHASES_RECONCILE_EXPIRY,
    );
  },

  async getAnalyticsSummary(params: Record<string, unknown> = {}) {
    const qs = toQueryString(params);
    return apiClient.get(
      `${API_ENDPOINTS.SERVICE_PACKAGES.ANALYTICS_SUMMARY}${qs}`,
    );
  },

  async lookupCustomers(search = ''): Promise<PackageLookupCustomer[]> {
    const qs = toQueryString(search ? { search } : {});
    const res = await apiClient.get<PackageLookupCustomer[]>(
      `${API_ENDPOINTS.SERVICE_PACKAGES.LOOKUP_CUSTOMERS}${qs}`,
    );
    return Array.isArray(res) ? res : [];
  },

  async lookupStaff(branchId?: string): Promise<PackageLookupStaff[]> {
    const qs = toQueryString(branchId ? { branchId } : {});
    const res = await apiClient.get<PackageLookupStaff[]>(
      `${API_ENDPOINTS.SERVICE_PACKAGES.LOOKUP_STAFF}${qs}`,
    );
    return Array.isArray(res) ? res : [];
  },

  async lookupServices(
    params: { status?: string; limit?: number } = {
      status: 'active',
      limit: 100,
    },
  ): Promise<PackageLookupService[]> {
    const qs = toQueryString(params);
    const res = await apiClient.get<
      { items?: PackageLookupService[] } | PackageLookupService[]
    >(`${API_ENDPOINTS.SERVICES.LIST_CREATE}${qs}`);
    if (Array.isArray(res)) return res;
    return Array.isArray(res?.items) ? res.items : [];
  },

  async lookupBranches(): Promise<PackageLookupBranch[]> {
    const qs = toQueryString({ status: 'active', limit: 100 });
    const res = await apiClient.get<
      | { items?: PackageLookupBranch[]; branches?: PackageLookupBranch[] }
      | PackageLookupBranch[]
    >(`${API_ENDPOINTS.BRANCHES.LIST}${qs}`);
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.items)) return res.items;
    if (Array.isArray(res?.branches)) return res.branches;
    return [];
  },

  // ---------------------------------------------------------------------------
  // Customer Portal Endpoints
  // ---------------------------------------------------------------------------
  async initiateCustomerLink(
    payload: { email: string } | { phoneNumber: string },
  ): Promise<CustomerLinkInitiateResponse> {
    return apiClient.post<CustomerLinkInitiateResponse>(
      API_ENDPOINTS.CUSTOMER_PORTAL_PACKAGES.LINK_INITIATE,
      payload,
    );
  },

  async verifyCustomerLink(payload: {
    challengeId: string;
    otpOrToken: string;
  }) {
    return apiClient.post(
      API_ENDPOINTS.CUSTOMER_PORTAL_PACKAGES.LINK_VERIFY,
      payload,
    );
  },

  async getMyPackages(
    params: Record<string, unknown> = {},
  ): Promise<CustomerPortalPackagesResponse> {
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 10);
    const qs = toQueryString({ ...params, page, limit });
    const res = await apiClient.get<CustomerPortalPackagesResponse>(
      `${API_ENDPOINTS.CUSTOMER_PORTAL_PACKAGES.MY_LIST}${qs}`,
    );
    return {
      ...normalizePaginated(res, page, limit),
      linked: Boolean(res?.linked),
      customer: res?.customer ?? null,
    };
  },

  async getMyPurchaseDetail(
    purchaseId: string,
  ): Promise<PackagePurchaseDetailRecord> {
    return apiClient.get<PackagePurchaseDetailRecord>(
      API_ENDPOINTS.CUSTOMER_PORTAL_PACKAGES.MY_DETAIL(purchaseId),
    );
  },
};
