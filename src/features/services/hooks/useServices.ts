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
import { servicesApi } from '../api/services.api';
import type {
  AddRequiredProductPayload,
  AddRequiredResourcePayload,
  BulkPriceAdjustmentPayload,
  CreateBranchPricingPayload,
  CreateServicePayload,
  ServiceListQuery,
  ServiceListResponse,
  ServiceStatus,
  UpdateBranchAvailabilityPayload,
  UpdateBranchPricingPayload,
  UpdateCommissionDefaultsPayload,
  UpdateRequiredProductPayload,
  UpdateRequiredResourcePayload,
  UpdateServiceMediaPayload,
  UpdateServicePayload,
  UploadServiceMediaJsonPayload,
} from '../types';

export const DEFAULT_SERVICE_PAGE_LIMIT = 10;

// -----------------------------------------------------------------------------
// QUERIES
// -----------------------------------------------------------------------------

export function useInfiniteServicesQuery(
  params: ServiceListQuery & { enabled?: boolean } = {},
) {
  const {
    enabled = true,
    organizationId,
    branchId,
    limit = DEFAULT_SERVICE_PAGE_LIMIT,
    search,
    categoryId,
    status,
    onlineBookingEnabled,
    sortBy,
    sortOrder,
  } = params;

  const filterKey = {
    limit,
    search: search ?? '',
    categoryId: categoryId ?? '',
    status: status ?? '',
    onlineBookingEnabled:
      onlineBookingEnabled === undefined ? '' : String(onlineBookingEnabled),
    sortBy: sortBy ?? 'createdAt',
    sortOrder: sortOrder ?? 'desc',
  };

  return useInfiniteQuery<ServiceListResponse>({
    queryKey: queryKeys.services.list(organizationId, branchId, filterKey),
    queryFn: ({ pageParam = 1 }) =>
      servicesApi.fetchServices(
        {
          search,
          categoryId,
          branchId,
          status,
          onlineBookingEnabled,
          sortBy,
          sortOrder,
          page: Number(pageParam),
          limit,
        },
        organizationId,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasNextPage
        ? (lastPage.pagination.page ?? 1) + 1
        : undefined,
    placeholderData: keepPreviousData,
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useServiceDetailsQuery(
  id: string | undefined,
  organizationId?: string | null,
  branchId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.services.detail(id ?? '', organizationId, branchId),
    queryFn: () =>
      servicesApi.fetchServiceById(id!, organizationId, branchId),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

export function useBranchPricingQuery(
  serviceId: string | undefined,
  organizationId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.services.pricing(serviceId ?? '', organizationId),
    queryFn: () =>
      servicesApi.fetchBranchPricing(serviceId!, { organizationId }),
    enabled: Boolean(serviceId),
  });
}

export function useBranchAvailabilityQuery(
  serviceId: string | undefined,
  organizationId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.services.availability(serviceId ?? '', organizationId),
    queryFn: () =>
      servicesApi.fetchBranchAvailability(serviceId!, { organizationId }),
    enabled: Boolean(serviceId),
  });
}

export function useCommissionDefaultsQuery(
  serviceId: string | undefined,
  organizationId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.services.commission(serviceId ?? '', organizationId),
    queryFn: () =>
      servicesApi.fetchCommissionDefaults(serviceId!, { organizationId }),
    enabled: Boolean(serviceId),
  });
}

export function useRequiredProductsQuery(
  serviceId: string | undefined,
  organizationId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.services.products(serviceId ?? '', organizationId),
    queryFn: () =>
      servicesApi.fetchRequiredProducts(serviceId!, { organizationId }),
    enabled: Boolean(serviceId),
  });
}

export function useActiveResourceTypesQuery(organizationId?: string | null) {
  return useQuery({
    queryKey: queryKeys.resourceTypes.list(organizationId, {
      status: 'active',
      limit: 100,
    }),
    queryFn: () =>
      servicesApi.fetchResourceTypes(
        { status: 'active', limit: 100 },
        organizationId,
      ),
    enabled: Boolean(organizationId),
  });
}

export function useRequiredResourcesQuery(
  serviceId: string | undefined,
  organizationId?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.services.resources(serviceId ?? '', organizationId),
    queryFn: () =>
      servicesApi.fetchRequiredResources(serviceId!, { organizationId }),
    enabled: Boolean(serviceId),
  });
}

// -----------------------------------------------------------------------------
// MUTATIONS
// -----------------------------------------------------------------------------

export function useServiceMutations(organizationId?: string | null) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const invalidateLists = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.services.lists() });

  const invalidateDetail = (serviceId: string) =>
    queryClient.invalidateQueries({
      queryKey: [...queryKeys.services.details(), serviceId],
    });

  const createService = useMutation({
    mutationFn: (dto: CreateServicePayload) =>
      servicesApi.createService(dto, { organizationId }),
    onSuccess: (data) => {
      void invalidateLists();
      showToast({
        message: `Service "${data.name}" created successfully`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to create service',
        variant: 'error',
      });
    },
  });

  const updateService = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateServicePayload }) =>
      servicesApi.updateService(id, dto, { organizationId }),
    onSuccess: (data) => {
      void invalidateLists();
      void invalidateDetail(data.id);
      showToast({
        message: `Service "${data.name}" updated successfully`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to update service',
        variant: 'error',
      });
    },
  });

  const quickEditPrice = useMutation({
    mutationFn: ({ id, price }: { id: string; price: number }) =>
      servicesApi.quickEditPrice(id, price, { organizationId }),
    onSuccess: (data) => {
      void invalidateLists();
      void invalidateDetail(data.id);
      showToast({
        message: 'Price updated successfully',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to update price',
        variant: 'error',
      });
    },
  });

  const quickEditStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ServiceStatus }) =>
      servicesApi.quickEditStatus(id, status, { organizationId }),
    onSuccess: (data) => {
      void invalidateLists();
      void invalidateDetail(data.id);
      showToast({
        message: `Status updated to ${data.status}`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to update status',
        variant: 'error',
      });
    },
  });

  const deleteService = useMutation({
    mutationFn: (id: string) =>
      servicesApi.deleteService(id, { organizationId }),
    onSuccess: (res) => {
      void invalidateLists();
      showToast({
        message: res?.message || 'Service deleted successfully',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to delete service',
        variant: 'error',
      });
    },
  });

  // Pricing overrides & bulk adjust
  const createBranchPricing = useMutation({
    mutationFn: ({
      serviceId,
      dto,
    }: {
      serviceId: string;
      dto: CreateBranchPricingPayload;
    }) => servicesApi.createBranchPricing(serviceId, dto, { organizationId }),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.services.pricing(vars.serviceId, organizationId),
      });
      void invalidateDetail(vars.serviceId);
      void invalidateLists();
      showToast({
        message: 'Branch price override added successfully',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to add branch price override',
        variant: 'error',
      });
    },
  });

  const updateBranchPricing = useMutation({
    mutationFn: ({
      serviceId,
      overrideId,
      dto,
    }: {
      serviceId: string;
      overrideId: string;
      dto: UpdateBranchPricingPayload;
    }) =>
      servicesApi.updateBranchPricing(serviceId, overrideId, dto, {
        organizationId,
      }),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.services.pricing(vars.serviceId, organizationId),
      });
      void invalidateDetail(vars.serviceId);
      void invalidateLists();
      showToast({
        message: 'Branch price override updated',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update branch override',
        variant: 'error',
      });
    },
  });

  const deleteBranchPricing = useMutation({
    mutationFn: ({
      serviceId,
      overrideId,
    }: {
      serviceId: string;
      overrideId: string;
    }) =>
      servicesApi.deleteBranchPricing(serviceId, overrideId, {
        organizationId,
      }),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.services.pricing(vars.serviceId, organizationId),
      });
      void invalidateDetail(vars.serviceId);
      void invalidateLists();
      showToast({
        message: 'Price override removed',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to remove price override',
        variant: 'error',
      });
    },
  });

  const bulkAdjustPrices = useMutation({
    mutationFn: (dto: BulkPriceAdjustmentPayload) =>
      servicesApi.bulkAdjustPrices(dto, { organizationId }),
    onSuccess: (data) => {
      if (!data.previewOnly) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.services.all });
        showToast({
          message: `Bulk price adjustment applied to ${data.appliedCount ?? 0} branch price item(s)`,
          variant: 'success',
        });
      }
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to adjust prices',
        variant: 'error',
      });
    },
  });

  // Media
  const uploadServiceMedia = useMutation({
    mutationFn: ({
      serviceId,
      payload,
    }: {
      serviceId: string;
      payload: FormData | UploadServiceMediaJsonPayload;
    }) => servicesApi.uploadServiceMedia(serviceId, payload, { organizationId }),
    onSuccess: (_data, vars) => {
      void invalidateDetail(vars.serviceId);
      void invalidateLists();
      showToast({
        message: 'Media uploaded successfully',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to upload media',
        variant: 'error',
      });
    },
  });

  const updateServiceMedia = useMutation({
    mutationFn: ({
      serviceId,
      mediaId,
      dto,
    }: {
      serviceId: string;
      mediaId: string;
      dto: UpdateServiceMediaPayload;
    }) =>
      servicesApi.updateServiceMedia(serviceId, mediaId, dto, {
        organizationId,
      }),
    onSuccess: (_data, vars) => {
      void invalidateDetail(vars.serviceId);
      showToast({
        message: 'Media details updated',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update media details',
        variant: 'error',
      });
    },
  });

  const deleteServiceMedia = useMutation({
    mutationFn: ({
      serviceId,
      mediaId,
    }: {
      serviceId: string;
      mediaId: string;
    }) =>
      servicesApi.deleteServiceMedia(serviceId, mediaId, { organizationId }),
    onSuccess: (_data, vars) => {
      void invalidateDetail(vars.serviceId);
      void invalidateLists();
      showToast({
        message: 'Media removed successfully',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to remove media',
        variant: 'error',
      });
    },
  });

  const reorderGallery = useMutation({
    mutationFn: ({
      serviceId,
      mediaIds,
    }: {
      serviceId: string;
      mediaIds: string[];
    }) =>
      servicesApi.reorderGallery(serviceId, mediaIds, { organizationId }),
    onSuccess: (_data, vars) => {
      void invalidateDetail(vars.serviceId);
      showToast({
        message: 'Gallery order updated',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update gallery order',
        variant: 'error',
      });
    },
  });

  // Branch availability
  const updateBranchAvailability = useMutation({
    mutationFn: ({
      serviceId,
      dto,
    }: {
      serviceId: string;
      dto: UpdateBranchAvailabilityPayload;
    }) =>
      servicesApi.updateBranchAvailability(serviceId, dto, { organizationId }),
    onSuccess: (data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.services.availability(vars.serviceId, organizationId),
      });
      void invalidateDetail(vars.serviceId);
      void invalidateLists();
      showToast({
        message: data.message || 'Branch availability updated',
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

  // Commission
  const updateCommissionDefaults = useMutation({
    mutationFn: ({
      serviceId,
      dto,
    }: {
      serviceId: string;
      dto: UpdateCommissionDefaultsPayload;
    }) =>
      servicesApi.updateCommissionDefaults(serviceId, dto, { organizationId }),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.services.commission(vars.serviceId, organizationId),
      });
      void invalidateDetail(vars.serviceId);
      showToast({
        message: 'Commission defaults saved',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to save commission defaults',
        variant: 'error',
      });
    },
  });

  // Required products
  const addRequiredProduct = useMutation({
    mutationFn: ({
      serviceId,
      dto,
    }: {
      serviceId: string;
      dto: AddRequiredProductPayload;
    }) => servicesApi.addRequiredProduct(serviceId, dto, { organizationId }),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.services.products(vars.serviceId, organizationId),
      });
      void invalidateDetail(vars.serviceId);
      showToast({
        message: 'Product added to service requirements',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to add product',
        variant: 'error',
      });
    },
  });

  const updateRequiredProduct = useMutation({
    mutationFn: ({
      serviceId,
      mappingId,
      dto,
    }: {
      serviceId: string;
      mappingId: string;
      dto: UpdateRequiredProductPayload;
    }) =>
      servicesApi.updateRequiredProduct(serviceId, mappingId, dto, {
        organizationId,
      }),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.services.products(vars.serviceId, organizationId),
      });
      showToast({
        message: 'Product requirement updated',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to update requirement',
        variant: 'error',
      });
    },
  });

  const deleteRequiredProduct = useMutation({
    mutationFn: ({
      serviceId,
      mappingId,
    }: {
      serviceId: string;
      mappingId: string;
    }) =>
      servicesApi.deleteRequiredProduct(serviceId, mappingId, {
        organizationId,
      }),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.services.products(vars.serviceId, organizationId),
      });
      void invalidateDetail(vars.serviceId);
      showToast({
        message: 'Product requirement removed',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to remove requirement',
        variant: 'error',
      });
    },
  });

  // Required resources
  const addRequiredResource = useMutation({
    mutationFn: ({
      serviceId,
      dto,
    }: {
      serviceId: string;
      dto: AddRequiredResourcePayload;
    }) => servicesApi.addRequiredResource(serviceId, dto, { organizationId }),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.services.resources(vars.serviceId, organizationId),
      });
      void invalidateDetail(vars.serviceId);
      showToast({
        message: 'Resource requirement added',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to add resource',
        variant: 'error',
      });
    },
  });

  const updateRequiredResource = useMutation({
    mutationFn: ({
      serviceId,
      mappingId,
      dto,
    }: {
      serviceId: string;
      mappingId: string;
      dto: UpdateRequiredResourcePayload;
    }) =>
      servicesApi.updateRequiredResource(serviceId, mappingId, dto, {
        organizationId,
      }),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.services.resources(vars.serviceId, organizationId),
      });
      showToast({
        message: 'Resource requirement updated',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message ||
          'Failed to update resource requirement',
        variant: 'error',
      });
    },
  });

  const deleteRequiredResource = useMutation({
    mutationFn: ({
      serviceId,
      mappingId,
    }: {
      serviceId: string;
      mappingId: string;
    }) =>
      servicesApi.deleteRequiredResource(serviceId, mappingId, {
        organizationId,
      }),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.services.resources(vars.serviceId, organizationId),
      });
      void invalidateDetail(vars.serviceId);
      showToast({
        message: 'Resource requirement removed',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message ||
          'Failed to remove resource requirement',
        variant: 'error',
      });
    },
  });

  return {
    createService,
    updateService,
    quickEditPrice,
    quickEditStatus,
    deleteService,
    createBranchPricing,
    updateBranchPricing,
    deleteBranchPricing,
    bulkAdjustPrices,
    uploadServiceMedia,
    updateServiceMedia,
    deleteServiceMedia,
    reorderGallery,
    updateBranchAvailability,
    updateCommissionDefaults,
    addRequiredProduct,
    updateRequiredProduct,
    deleteRequiredProduct,
    addRequiredResource,
    updateRequiredResource,
    deleteRequiredResource,
  };
}
