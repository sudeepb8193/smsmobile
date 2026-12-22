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
import type { LocalMediaFile } from '@/lib/media/mediaService';
import { addonsApi } from '../api/addons.api';
import type {
  AddonDetailRecord,
  AddonListQuery,
  AddonRecord,
  AddonServiceMappingInput,
  AddonServiceMappingsResponse,
  AddonStatus,
  CreateAddonPayload,
  PaginatedAddonResponse,
  UpdateAddonBranchAvailabilityPayload,
  UpdateAddonCommissionPayload,
  UpdateAddonPayload,
} from '../types';

export const DEFAULT_ADDON_PAGE_LIMIT = 10;

// -----------------------------------------------------------------------------
// QUERIES
// -----------------------------------------------------------------------------

export function useInfiniteAddonsQuery(
  params: AddonListQuery & { enabled?: boolean } = {},
) {
  const {
    enabled = true,
    limit = DEFAULT_ADDON_PAGE_LIMIT,
    search,
    addonType,
    status,
    branchId,
    onlineBookingEnabled,
    sortBy,
    sortOrder,
  } = params;

  const filterKey = {
    limit,
    search: search ?? '',
    addonType: addonType ?? '',
    status: status ?? '',
    branchId: branchId ?? '',
    onlineBookingEnabled:
      onlineBookingEnabled === undefined ? '' : String(onlineBookingEnabled),
    sortBy: sortBy ?? 'createdAt',
    sortOrder: sortOrder ?? 'desc',
  };

  return useInfiniteQuery<PaginatedAddonResponse<AddonRecord>>({
    queryKey: queryKeys.addons.list(filterKey),
    queryFn: ({ pageParam = 1 }) =>
      addonsApi.listAddons({
        page: Number(pageParam),
        limit,
        search,
        addonType,
        status,
        branchId,
        onlineBookingEnabled,
        sortBy,
        sortOrder,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasNextPage ? (lastPage.page ?? 1) + 1 : undefined,
    placeholderData: keepPreviousData,
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useAddonDetailQuery(
  id: string | undefined,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.addons.detail(id ?? ''),
    queryFn: () => addonsApi.getAddonById(id!),
    enabled:
      Boolean(id) &&
      (options.enabled !== undefined ? options.enabled : true),
    staleTime: 30 * 1000,
  });
}

export function useSearchCatalogProductsQuery(
  search = '',
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.addons.productSearch(search),
    queryFn: () => addonsApi.searchCatalogProducts(search),
    enabled: options.enabled !== undefined ? options.enabled : true,
    staleTime: 30 * 1000,
  });
}

export function useSearchCompatibleServicesQuery(
  search = '',
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.addons.serviceSearch(search),
    queryFn: () => addonsApi.searchCompatibleServices(search),
    enabled: options.enabled !== undefined ? options.enabled : true,
    staleTime: 30 * 1000,
  });
}

export function useAddonServiceMappingsQuery(
  addonId: string | undefined,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.addons.services(addonId ?? ''),
    queryFn: () => addonsApi.getServiceMappings(addonId!),
    enabled:
      Boolean(addonId) &&
      (options.enabled !== undefined ? options.enabled : true),
    staleTime: 30 * 1000,
  });
}

export function useAddonBranchAvailabilityQuery(
  addonId: string | undefined,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.addons.branchAvailability(addonId ?? ''),
    queryFn: () => addonsApi.getBranchAvailability(addonId!),
    enabled:
      Boolean(addonId) &&
      (options.enabled !== undefined ? options.enabled : true),
    staleTime: 20 * 1000,
  });
}

export function useAddonCommissionQuery(
  addonId: string | undefined,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.addons.commission(addonId ?? ''),
    queryFn: () => addonsApi.getCommission(addonId!),
    enabled:
      Boolean(addonId) &&
      (options.enabled !== undefined ? options.enabled : true),
    staleTime: 30 * 1000,
  });
}

// -----------------------------------------------------------------------------
// MUTATIONS
// -----------------------------------------------------------------------------

export function useAddonMutations() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const invalidateLists = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.addons.lists() });
  };

  const createAddon = useMutation({
    mutationFn: (payload: CreateAddonPayload) => addonsApi.createAddon(payload),
    onSuccess: (data) => {
      void invalidateLists();
      showToast({
        message: `Add-on "${data.name}" created successfully`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to create add-on',
        variant: 'error',
      });
    },
  });

  const updateAddon = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateAddonPayload;
    }) => addonsApi.updateAddon(id, payload),
    onSuccess: (data, vars) => {
      void invalidateLists();
      void queryClient.invalidateQueries({
        queryKey: queryKeys.addons.detail(vars.id),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.addons.branchAvailability(vars.id),
      });
      showToast({
        message: `Add-on "${data.name}" updated successfully`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to update add-on',
        variant: 'error',
      });
    },
  });

  const updateAddonStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AddonStatus }) =>
      addonsApi.updateAddonStatus(id, status),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.addons.detail(id) });
      const prevDetail = queryClient.getQueryData<AddonDetailRecord>(
        queryKeys.addons.detail(id),
      );
      if (prevDetail) {
        queryClient.setQueryData<AddonDetailRecord>(queryKeys.addons.detail(id), {
          ...prevDetail,
          status,
        });
      }
      return { prevDetail };
    },
    onSuccess: (data, vars) => {
      void invalidateLists();
      void queryClient.invalidateQueries({
        queryKey: queryKeys.addons.detail(vars.id),
      });
      showToast({
        message: `Add-on ${data.status === 'active' ? 'activated' : 'deactivated'}`,
        variant: 'success',
      });
    },
    onError: (err, vars, ctx) => {
      if (ctx?.prevDetail) {
        queryClient.setQueryData(queryKeys.addons.detail(vars.id), ctx.prevDetail);
      }
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update add-on status',
        variant: 'error',
      });
    },
  });

  const uploadAddonImage = useMutation({
    mutationFn: ({ id, file }: { id: string; file: LocalMediaFile }) =>
      addonsApi.uploadAddonImage(id, file),
    onSuccess: (_res, vars) => {
      void invalidateLists();
      void queryClient.invalidateQueries({
        queryKey: queryKeys.addons.detail(vars.id),
      });
      showToast({
        message: 'Add-on image uploaded',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to upload add-on image',
        variant: 'error',
      });
    },
  });

  const deleteAddon = useMutation({
    mutationFn: (id: string) => addonsApi.deleteAddon(id),
    onSuccess: (data, id) => {
      void invalidateLists();
      queryClient.removeQueries({ queryKey: queryKeys.addons.detail(id) });
      showToast({
        message: data?.message || 'Add-on deleted successfully',
        variant: 'success',
      });
    },
    onError: (err) => {
      const apiErr = normalizeApiError(err);
      if (apiErr.code === 'CANNOT_DELETE_REFERENCED_ADDON') {
        return;
      }
      showToast({
        message: apiErr.message || 'Failed to delete add-on',
        variant: 'error',
      });
    },
  });

  const addServiceMappings = useMutation({
    mutationFn: ({
      addonId,
      mappings,
    }: {
      addonId: string;
      mappings: AddonServiceMappingInput[];
    }) => addonsApi.addServiceMappings(addonId, mappings),
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.addons.services(vars.addonId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.addons.detail(vars.addonId),
      });
      void invalidateLists();
      showToast({
        message: 'Compatible services mapped successfully',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to map compatible services',
        variant: 'error',
      });
    },
  });

  const toggleMappingRecommended = useMutation({
    mutationFn: ({
      addonId,
      serviceId,
      isRecommended,
    }: {
      addonId: string;
      serviceId: string;
      isRecommended: boolean;
    }) =>
      addonsApi.updateServiceMappingRecommended(
        addonId,
        serviceId,
        isRecommended,
      ),
    onMutate: async ({ addonId, serviceId, isRecommended }) => {
      await queryClient.cancelQueries({
        queryKey: queryKeys.addons.services(addonId),
      });
      const previous = queryClient.getQueryData<AddonServiceMappingsResponse>(
        queryKeys.addons.services(addonId),
      );
      if (previous?.items) {
        queryClient.setQueryData<AddonServiceMappingsResponse>(
          queryKeys.addons.services(addonId),
          {
            ...previous,
            items: previous.items.map((item) =>
              item.serviceId === serviceId
                ? { ...item, isRecommended }
                : item,
            ),
          },
        );
      }
      return { previous };
    },
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.addons.services(vars.addonId),
      });
      showToast({
        message: 'Recommendation status updated',
        variant: 'success',
      });
    },
    onError: (err, vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(
          queryKeys.addons.services(vars.addonId),
          ctx.previous,
        );
      }
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update recommendation',
        variant: 'error',
      });
    },
  });

  const removeServiceMapping = useMutation({
    mutationFn: ({
      addonId,
      serviceId,
    }: {
      addonId: string;
      serviceId: string;
    }) => addonsApi.removeServiceMapping(addonId, serviceId),
    onSuccess: (res, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.addons.services(vars.addonId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.addons.detail(vars.addonId),
      });
      void invalidateLists();
      showToast({
        message: res?.message || 'Service mapping removed',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to remove service mapping',
        variant: 'error',
      });
    },
  });

  const updateBranchAvailability = useMutation({
    mutationFn: ({
      addonId,
      payload,
    }: {
      addonId: string;
      payload: UpdateAddonBranchAvailabilityPayload;
    }) => addonsApi.updateBranchAvailability(addonId, payload),
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.addons.branchAvailability(vars.addonId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.addons.detail(vars.addonId),
      });
      void invalidateLists();
      showToast({
        message: 'Branch availability updated successfully',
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

  const updateCommission = useMutation({
    mutationFn: ({
      addonId,
      payload,
    }: {
      addonId: string;
      payload: UpdateAddonCommissionPayload;
    }) => addonsApi.updateCommission(addonId, payload),
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.addons.commission(vars.addonId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.addons.detail(vars.addonId),
      });
      void invalidateLists();
      showToast({
        message: 'Add-on commission configuration saved',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update commission',
        variant: 'error',
      });
    },
  });

  return {
    createAddon,
    updateAddon,
    updateAddonStatus,
    uploadAddonImage,
    deleteAddon,
    addServiceMappings,
    toggleMappingRecommended,
    removeServiceMapping,
    updateBranchAvailability,
    updateCommission,
  };
}
