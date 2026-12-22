import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { normalizeApiError } from '@/lib/api/errors';
import { useToast } from '@/hooks';
import { servicePackagesApi } from '../api/servicePackages.api';
import type {
  CancelPurchasePayload,
  CreatePackageItemPayload,
  CreateServicePackagePayload,
  PackagePurchaseRecord,
  PackageStatus,
  PaginatedPackageResponse,
  RedeemPackagePayload,
  SellPackagePayload,
  ServicePackageListQuery,
  ServicePackageRecord,
  UpdateServicePackagePayload,
  CustomerPortalPackagesResponse,
} from '../types';

export const DEFAULT_PACKAGE_PAGE_LIMIT = 10;

// -----------------------------------------------------------------------------
// QUERIES
// -----------------------------------------------------------------------------

export function useInfiniteServicePackagesQuery(
  params: ServicePackageListQuery & { enabled?: boolean } = {},
) {
  const {
    enabled = true,
    limit = DEFAULT_PACKAGE_PAGE_LIMIT,
    search,
    status,
    usageLimitType,
    branchId,
  } = params;

  const filterKey = {
    limit,
    search: search ?? '',
    status: status ?? '',
    usageLimitType: usageLimitType ?? '',
    branchId: branchId ?? '',
  };

  return useInfiniteQuery<PaginatedPackageResponse<ServicePackageRecord>>({
    queryKey: queryKeys.servicePackages.list(filterKey),
    queryFn: ({ pageParam = 1 }) =>
      servicePackagesApi.listPackages({
        page: Number(pageParam),
        limit,
        search,
        status,
        usageLimitType,
        branchId,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasNextPage
        ? (lastPage.page ?? 1) + 1
        : undefined,
    placeholderData: keepPreviousData,
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useServicePackageDetailQuery(
  id: string | undefined,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.servicePackages.detail(id ?? ''),
    queryFn: () => servicePackagesApi.getPackageDetail(id!),
    enabled:
      Boolean(id) &&
      (options.enabled !== undefined ? options.enabled : true),
    staleTime: 30 * 1000,
  });
}

export function useInfinitePackagePurchasesQuery(
  params: {
    packageId?: string;
    search?: string;
    status?: string;
    branchId?: string;
    limit?: number;
    enabled?: boolean;
  } = {},
) {
  const {
    enabled = true,
    limit = DEFAULT_PACKAGE_PAGE_LIMIT,
    packageId,
    search,
    status,
    branchId,
  } = params;

  const filterKey = {
    limit,
    packageId: packageId ?? '',
    search: search ?? '',
    status: status ?? '',
    branchId: branchId ?? '',
  };

  return useInfiniteQuery<PaginatedPackageResponse<PackagePurchaseRecord>>({
    queryKey: queryKeys.servicePackages.purchases(filterKey),
    queryFn: ({ pageParam = 1 }) =>
      servicePackagesApi.listPurchases({
        page: Number(pageParam),
        limit,
        packageId,
        search,
        status,
        branchId,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasNextPage
        ? (lastPage.page ?? 1) + 1
        : undefined,
    placeholderData: keepPreviousData,
    enabled,
    staleTime: 15 * 1000,
  });
}

export function usePackagePurchaseDetailQuery(
  purchaseId: string | undefined,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.servicePackages.purchaseDetail(purchaseId ?? ''),
    queryFn: () => servicePackagesApi.getPurchaseDetail(purchaseId!),
    enabled:
      Boolean(purchaseId) &&
      (options.enabled !== undefined ? options.enabled : true),
    staleTime: 10 * 1000,
  });
}

export function useCustomerPackagePurchasesQuery(
  customerId: string | undefined,
  params: Record<string, unknown> = {},
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.servicePackages.customerPurchases(
      customerId ?? '',
      params,
    ),
    queryFn: () =>
      servicePackagesApi.listCustomerPurchases(customerId!, params),
    enabled:
      Boolean(customerId) &&
      (options.enabled !== undefined ? options.enabled : true),
    staleTime: 15 * 1000,
  });
}

export function useExpiringCountQuery(
  params: { days?: number; branchId?: string } = {},
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.servicePackages.expiring({ ...params, limit: 1 }),
    queryFn: () =>
      servicePackagesApi.getExpiringPurchases({ ...params, page: 1, limit: 1 }),
    enabled: options.enabled ?? true,
    staleTime: 30 * 1000,
  });
}

export function useInfiniteExpiringPackagesQuery(
  params: {
    days?: number;
    branchId?: string;
    limit?: number;
    enabled?: boolean;
  } = {},
) {
  const {
    enabled = true,
    limit = DEFAULT_PACKAGE_PAGE_LIMIT,
    days = 7,
    branchId,
  } = params;

  return useInfiniteQuery<PaginatedPackageResponse<PackagePurchaseRecord>>({
    queryKey: queryKeys.servicePackages.expiring({
      days,
      branchId: branchId ?? '',
      limit,
    }),
    queryFn: ({ pageParam = 1 }) =>
      servicePackagesApi.getExpiringPurchases({
        page: Number(pageParam),
        limit,
        days,
        branchId,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasNextPage
        ? (lastPage.page ?? 1) + 1
        : undefined,
    placeholderData: keepPreviousData,
    enabled,
    staleTime: 30 * 1000,
  });
}

export function usePackageAnalyticsQuery(
  params: Record<string, unknown> = {},
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.servicePackages.analytics(params),
    queryFn: () => servicePackagesApi.getAnalyticsSummary(params),
    enabled: options.enabled ?? true,
    staleTime: 30 * 1000,
  });
}

export function useInfiniteMyPortalPackagesQuery(
  params: { limit?: number; enabled?: boolean } = {},
) {
  const { enabled = true, limit = DEFAULT_PACKAGE_PAGE_LIMIT } = params;

  return useInfiniteQuery<CustomerPortalPackagesResponse>({
    queryKey: queryKeys.servicePackages.portalMy({ limit }),
    queryFn: ({ pageParam = 1 }) =>
      servicePackagesApi.getMyPackages({ page: Number(pageParam), limit }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasNextPage
        ? (lastPage.page ?? 1) + 1
        : undefined,
    enabled,
    staleTime: 15 * 1000,
  });
}

export function useMyPortalPurchaseDetailQuery(
  purchaseId: string | undefined,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.servicePackages.portalDetail(purchaseId ?? ''),
    queryFn: () => servicePackagesApi.getMyPurchaseDetail(purchaseId!),
    enabled:
      Boolean(purchaseId) &&
      (options.enabled !== undefined ? options.enabled : true),
    staleTime: 10 * 1000,
  });
}

// -----------------------------------------------------------------------------
// MUTATIONS
// -----------------------------------------------------------------------------

export function useServicePackageMutations() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const invalidateAll = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.servicePackages.all });

  const createPackage = useMutation({
    mutationFn: (payload: CreateServicePackagePayload) =>
      servicePackagesApi.createPackage(payload),
    onSuccess: (res) => {
      void invalidateAll();
      showToast({
        message: res?.warning
          ? `Package created (${res.warning})`
          : 'Service package created successfully',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message ||
          'Failed to create service package',
        variant: 'error',
      });
    },
  });

  const updatePackage = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateServicePackagePayload;
    }) => servicePackagesApi.updatePackage(id, payload),
    onSuccess: (res) => {
      void invalidateAll();
      showToast({
        message: res?.warning || 'Service package updated',
        variant: res?.warning ? 'info' : 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message ||
          'Failed to update service package',
        variant: 'error',
      });
    },
  });

  const updatePackageStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: PackageStatus }) =>
      servicePackagesApi.updatePackageStatus(id, status),
    onSuccess: () => {
      void invalidateAll();
      showToast({ message: 'Package status updated', variant: 'success' });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update package status',
        variant: 'error',
      });
    },
  });

  const uploadPackageMedia = useMutation({
    mutationFn: ({ id, file }: { id: string; file: FormData }) =>
      servicePackagesApi.uploadPackageMedia(id, file),
    onSuccess: () => {
      void invalidateAll();
      showToast({ message: 'Package image uploaded', variant: 'success' });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to upload package image',
        variant: 'error',
      });
    },
  });

  const deletePackage = useMutation({
    mutationFn: (id: string) => servicePackagesApi.deletePackage(id),
    onSuccess: () => {
      void invalidateAll();
      showToast({ message: 'Service package deleted', variant: 'success' });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Cannot delete service package',
        variant: 'error',
      });
    },
  });

  const replaceComposition = useMutation({
    mutationFn: ({
      packageId,
      items,
    }: {
      packageId: string;
      items: CreatePackageItemPayload[];
    }) => servicePackagesApi.replaceComposition(packageId, items),
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.servicePackages.detail(vars.packageId),
      });
      void invalidateAll();
      showToast({
        message:
          'Package service composition updated (applies to future sales)',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update composition',
        variant: 'error',
      });
    },
  });

  const updateBranchAvailability = useMutation({
    mutationFn: ({
      packageId,
      payload,
    }: {
      packageId: string;
      payload: {
        availableEverywhere?: boolean;
        branches?: { branchId: string; isAvailable: boolean }[];
      };
    }) => servicePackagesApi.updateBranchAvailability(packageId, payload),
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.servicePackages.detail(vars.packageId),
      });
      void invalidateAll();
      showToast({
        message: 'Branch availability updated',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message ||
          'Failed to update branch availability',
        variant: 'error',
      });
    },
  });

  const sellPackage = useMutation({
    mutationFn: ({
      packageId,
      payload,
    }: {
      packageId: string;
      payload: SellPackagePayload;
    }) => servicePackagesApi.sellPackage(packageId, payload),
    onSuccess: (res) => {
      void invalidateAll();
      showToast({
        message: res?.idempotentReplay
          ? 'Existing package sale confirmed'
          : 'Package sold & customer balance activated',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to sell package',
        variant: 'error',
      });
    },
  });

  const redeemPackage = useMutation({
    mutationFn: ({
      purchaseId,
      payload,
    }: {
      purchaseId: string;
      payload: RedeemPackagePayload;
    }) => servicePackagesApi.redeemPackage(purchaseId, payload),
    onSuccess: (res) => {
      void invalidateAll();
      showToast({
        message: res?.idempotentReplay
          ? 'Redemption already recorded for this request'
          : 'Service session redeemed from package',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message ||
          'Failed to redeem package session',
        variant: 'error',
      });
    },
  });

  const reverseRedemption = useMutation({
    mutationFn: ({
      purchaseId,
      usageLogId,
      reason,
    }: {
      purchaseId: string;
      usageLogId: string;
      reason: string;
    }) =>
      servicePackagesApi.reverseRedemption(purchaseId, usageLogId, reason),
    onSuccess: () => {
      void invalidateAll();
      showToast({
        message: 'Redemption reversed and balance recalculated',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to reverse redemption',
        variant: 'error',
      });
    },
  });

  const cancelPurchase = useMutation({
    mutationFn: ({
      purchaseId,
      payload,
    }: {
      purchaseId: string;
      payload: CancelPurchasePayload;
    }) => servicePackagesApi.cancelPurchase(purchaseId, payload),
    onSuccess: () => {
      void invalidateAll();
      showToast({
        message: 'Customer package purchase cancelled',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message ||
          'Failed to cancel package purchase',
        variant: 'error',
      });
    },
  });

  const reconcileExpiry = useMutation({
    mutationFn: () => servicePackagesApi.reconcileExpiredPurchases(),
    onSuccess: (res) => {
      void invalidateAll();
      showToast({
        message: `Expiry check complete (${res?.expiredCount ?? 0} overdue purchase(s) updated)`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to sync package expiry',
        variant: 'error',
      });
    },
  });

  return {
    createPackage,
    updatePackage,
    updatePackageStatus,
    uploadPackageMedia,
    deletePackage,
    replaceComposition,
    updateBranchAvailability,
    sellPackage,
    redeemPackage,
    reverseRedemption,
    cancelPurchase,
    reconcileExpiry,
  };
}
