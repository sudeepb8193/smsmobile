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
import { resourcesApi } from '../api/resources.api';
import type {
  BulkCreateResourcesPayload,
  CreateResourcePayload,
  MaintenanceMutationPayload,
  PaginatedResourceResponse,
  ResourceBlockMutationPayload,
  ResourceBlockRecord,
  ResourceMaintenanceLogRecord,
  ResourceRecord,
  ResourceStatus,
  ResourceTypeFormPayload,
  ResourceTypeRecord,
  ResourceTypeStatus,
  UpdateResourcePayload,
} from '../types';

export const DEFAULT_RESOURCE_PAGE_LIMIT = 10;

// =============================================================================
// OVERVIEW & AVAILABILITY
// =============================================================================

export function useResourceOverviewQuery(
  organizationId?: string | null,
  branchId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.resources.overview(organizationId, branchId),
    queryFn: () =>
      resourcesApi.fetchResourceOverview(
        branchId ? { branchId } : {},
        organizationId,
      ),
    enabled: Boolean(organizationId && enabled),
    staleTime: 30 * 1000,
  });
}

export function useBranchResourcesAvailabilityQuery(
  organizationId: string | null | undefined,
  params: {
    branchId: string;
    date: string;
    resourceTypeId?: string;
  },
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.resources.availability(
      organizationId,
      params.branchId,
      params,
    ),
    queryFn: () =>
      resourcesApi.fetchBranchResourcesAvailability(params, organizationId),
    enabled: Boolean(
      organizationId && params.branchId && params.date && enabled,
    ),
    staleTime: 20 * 1000,
  });
}

// =============================================================================
// TASK 14.1 — RESOURCE TYPES
// =============================================================================

export function useInfiniteResourceTypesQuery(
  organizationId?: string | null,
  params: {
    search?: string;
    category?: string;
    status?: string;
    limit?: number;
  } = {},
  enabled = true,
) {
  const limit = params.limit ?? DEFAULT_RESOURCE_PAGE_LIMIT;
  const filterKey = {
    limit,
    search: params.search ?? '',
    category: params.category ?? 'all',
    status: params.status ?? 'all',
  };

  return useInfiniteQuery<PaginatedResourceResponse<ResourceTypeRecord>>({
    queryKey: queryKeys.resources.types(organizationId, {
      ...filterKey,
      mode: 'infinite',
    }),
    queryFn: ({ pageParam = 1 }) =>
      resourcesApi.fetchResourceTypes(
        {
          page: Number(pageParam),
          limit,
          search: params.search,
          category: params.category,
          status: params.status,
        },
        organizationId,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasNextPage ? (lastPage.page ?? 1) + 1 : undefined,
    placeholderData: keepPreviousData,
    enabled: Boolean(organizationId && enabled),
    staleTime: 30 * 1000,
  });
}

export function useResourceTypesSelectQuery(
  organizationId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.resources.types(organizationId, {
      limit: 100,
      mode: 'select',
    }),
    queryFn: () =>
      resourcesApi.fetchResourceTypes({ limit: 100, page: 1 }, organizationId),
    enabled: Boolean(organizationId && enabled),
    staleTime: 60 * 1000,
  });
}

export function useResourceTypeDetailQuery(
  organizationId?: string | null,
  id?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.resources.typeDetail(organizationId, id),
    queryFn: () => resourcesApi.fetchResourceTypeById(id!, organizationId),
    enabled: Boolean(organizationId && id),
    staleTime: 30 * 1000,
  });
}

// =============================================================================
// TASK 14.2 — RESOURCE INSTANCES
// =============================================================================

export function useInfiniteResourcesQuery(
  organizationId?: string | null,
  branchId?: string | null,
  params: {
    search?: string;
    resourceTypeId?: string;
    status?: string;
    limit?: number;
  } = {},
  enabled = true,
) {
  const limit = params.limit ?? DEFAULT_RESOURCE_PAGE_LIMIT;
  const effectiveParams = {
    limit,
    search: params.search ?? '',
    resourceTypeId: params.resourceTypeId ?? 'all',
    status: params.status ?? 'all',
    ...(branchId ? { branchId } : {}),
  };

  return useInfiniteQuery<PaginatedResourceResponse<ResourceRecord>>({
    queryKey: queryKeys.resources.list(organizationId, branchId, {
      ...effectiveParams,
      mode: 'infinite',
    }),
    queryFn: ({ pageParam = 1 }) =>
      resourcesApi.fetchResources(
        {
          ...effectiveParams,
          page: Number(pageParam),
        },
        organizationId,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasNextPage ? (lastPage.page ?? 1) + 1 : undefined,
    placeholderData: keepPreviousData,
    enabled: Boolean(organizationId && enabled),
    staleTime: 30 * 1000,
  });
}

export function useResourcesSelectQuery(
  organizationId?: string | null,
  branchId?: string | null,
  enabled = true,
) {
  const effectiveParams = {
    limit: 100,
    page: 1,
    ...(branchId ? { branchId } : {}),
  };
  return useQuery({
    queryKey: queryKeys.resources.list(organizationId, branchId, {
      ...effectiveParams,
      mode: 'select',
    }),
    queryFn: () =>
      resourcesApi.fetchResources(effectiveParams, organizationId),
    enabled: Boolean(organizationId && enabled),
    staleTime: 30 * 1000,
  });
}

export function useResourceDetailQuery(
  organizationId?: string | null,
  id?: string | null,
) {
  return useQuery({
    queryKey: queryKeys.resources.detail(organizationId, id),
    queryFn: () => resourcesApi.fetchResourceById(id!, organizationId),
    enabled: Boolean(organizationId && id),
    staleTime: 20 * 1000,
  });
}

// =============================================================================
// TASK 14.3 — RESOURCE BLOCKS
// =============================================================================

export function useInfiniteResourceBlocksQuery(
  organizationId?: string | null,
  branchId?: string | null,
  params: {
    resourceId?: string;
    reasonCategory?: string;
    search?: string;
    limit?: number;
  } = {},
  enabled = true,
) {
  const limit = params.limit ?? DEFAULT_RESOURCE_PAGE_LIMIT;
  const effectiveParams = {
    limit,
    resourceId: params.resourceId ?? 'all',
    reasonCategory: params.reasonCategory ?? 'all',
    search: params.search ?? '',
    ...(branchId ? { branchId } : {}),
  };

  return useInfiniteQuery<PaginatedResourceResponse<ResourceBlockRecord>>({
    queryKey: queryKeys.resources.blocks(organizationId, branchId, {
      ...effectiveParams,
      mode: 'infinite',
    }),
    queryFn: ({ pageParam = 1 }) =>
      resourcesApi.fetchResourceBlocks(
        {
          ...effectiveParams,
          page: Number(pageParam),
        },
        organizationId,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasNextPage ? (lastPage.page ?? 1) + 1 : undefined,
    placeholderData: keepPreviousData,
    enabled: Boolean(organizationId && enabled),
    staleTime: 20 * 1000,
  });
}

// =============================================================================
// TASK 14.4 — RESOURCE MAINTENANCE
// =============================================================================

export function useInfiniteMaintenanceLogsQuery(
  organizationId?: string | null,
  branchId?: string | null,
  params: {
    resourceId?: string;
    maintenanceType?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
    limit?: number;
  } = {},
  enabled = true,
) {
  const limit = params.limit ?? DEFAULT_RESOURCE_PAGE_LIMIT;
  const effectiveParams = {
    limit,
    resourceId: params.resourceId ?? 'all',
    maintenanceType: params.maintenanceType ?? 'all',
    status: params.status ?? 'all',
    startDate: params.startDate ?? '',
    endDate: params.endDate ?? '',
    search: params.search ?? '',
    ...(branchId ? { branchId } : {}),
  };

  return useInfiniteQuery<
    PaginatedResourceResponse<ResourceMaintenanceLogRecord>
  >({
    queryKey: queryKeys.resources.maintenance(organizationId, branchId, {
      ...effectiveParams,
      mode: 'infinite',
    }),
    queryFn: ({ pageParam = 1 }) =>
      resourcesApi.fetchMaintenanceLogs(
        {
          ...effectiveParams,
          page: Number(pageParam),
        },
        organizationId,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasNextPage ? (lastPage.page ?? 1) + 1 : undefined,
    placeholderData: keepPreviousData,
    enabled: Boolean(organizationId && enabled),
    staleTime: 20 * 1000,
  });
}

export function useResourceMaintenanceHistoryQuery(
  organizationId?: string | null,
  resourceId?: string | null,
  params: Record<string, unknown> = { limit: 25 },
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.resources.resourceMaintenance(
      organizationId,
      resourceId,
      params,
    ),
    queryFn: () =>
      resourcesApi.fetchResourceMaintenanceHistory(
        resourceId!,
        params,
        organizationId,
      ),
    enabled: Boolean(organizationId && resourceId && enabled),
    staleTime: 20 * 1000,
  });
}

// =============================================================================
// MUTATIONS
// =============================================================================

export function useResourceMutations(organizationId?: string | null) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const invalidateAll = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.resources.all });
  };

  const createResourceType = useMutation({
    mutationFn: (dto: ResourceTypeFormPayload) =>
      resourcesApi.createResourceType(dto, organizationId),
    onSuccess: (data) => {
      void invalidateAll();
      showToast({
        message: `Resource type "${data.name}" created successfully`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to create resource type',
        variant: 'error',
      });
    },
  });

  const updateResourceType = useMutation({
    mutationFn: ({
      id,
      dto,
    }: {
      id: string;
      dto: Partial<ResourceTypeFormPayload>;
    }) => resourcesApi.updateResourceType(id, dto, organizationId),
    onSuccess: (data) => {
      void invalidateAll();
      showToast({
        message: `Resource type "${data.name}" updated successfully`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update resource type',
        variant: 'error',
      });
    },
  });

  const updateResourceTypeStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ResourceTypeStatus }) =>
      resourcesApi.updateResourceTypeStatus(id, status, organizationId),
    onSuccess: (data) => {
      void invalidateAll();
      showToast({
        message: `Resource type "${data.name}" ${
          data.status === 'active' ? 'activated' : 'deactivated'
        }`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message ||
          'Failed to update resource type status',
        variant: 'error',
      });
    },
  });

  const deleteResourceType = useMutation({
    mutationFn: (id: string) =>
      resourcesApi.deleteResourceType(id, organizationId),
    onSuccess: (res) => {
      void invalidateAll();
      showToast({
        message: res?.message || 'Resource type deleted',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Cannot delete resource type',
        variant: 'error',
      });
    },
  });

  const createResource = useMutation({
    mutationFn: (dto: CreateResourcePayload) =>
      resourcesApi.createResource(dto, organizationId),
    onSuccess: (data) => {
      void invalidateAll();
      showToast({
        message: `Resource "${data.label}" created successfully`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to create resource',
        variant: 'error',
      });
    },
  });

  const bulkCreateResources = useMutation({
    mutationFn: (dto: BulkCreateResourcesPayload) =>
      resourcesApi.bulkCreateResources(dto, organizationId),
    onSuccess: (res) => {
      void invalidateAll();
      showToast({
        message: res?.message || `${res?.count || 0} resource(s) created`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Bulk resource creation failed',
        variant: 'error',
      });
    },
  });

  const updateResource = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateResourcePayload }) =>
      resourcesApi.updateResource(id, dto, organizationId),
    onSuccess: (data) => {
      void invalidateAll();
      showToast({
        message: `Resource "${data.label}" updated`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to update resource',
        variant: 'error',
      });
    },
  });

  const updateResourceStatus = useMutation({
    mutationFn: ({
      id,
      dto,
    }: {
      id: string;
      dto: { status: ResourceStatus };
    }) => resourcesApi.updateResourceStatus(id, dto, organizationId),
    onSuccess: (res) => {
      void invalidateAll();
      const label = res?.resource?.label || 'Resource';
      const status = res?.resource?.status || '';
      showToast({
        message: `${label} status updated to ${status.replace('_', ' ')}`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update resource status',
        variant: 'error',
      });
    },
  });

  const deleteResource = useMutation({
    mutationFn: (id: string) => resourcesApi.deleteResource(id, organizationId),
    onSuccess: (res) => {
      void invalidateAll();
      showToast({
        message: res?.message || 'Resource deleted',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to delete resource',
        variant: 'error',
      });
    },
  });

  const createResourceBlock = useMutation({
    mutationFn: (dto: ResourceBlockMutationPayload) =>
      resourcesApi.createResourceBlock(dto, organizationId),
    onSuccess: () => {
      void invalidateAll();
      showToast({
        message: 'Resource block created successfully',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to create resource block',
        variant: 'error',
      });
    },
  });

  const bulkCreateResourceBlocks = useMutation({
    mutationFn: (dto: ResourceBlockMutationPayload) =>
      resourcesApi.bulkCreateResourceBlocks(dto, organizationId),
    onSuccess: (res) => {
      void invalidateAll();
      showToast({
        message: res?.message || 'Resources blocked successfully',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to bulk-block resources',
        variant: 'error',
      });
    },
  });

  const updateResourceBlock = useMutation({
    mutationFn: ({
      id,
      dto,
    }: {
      id: string;
      dto: Partial<ResourceBlockMutationPayload>;
    }) => resourcesApi.updateResourceBlock(id, dto, organizationId),
    onSuccess: () => {
      void invalidateAll();
      showToast({ message: 'Resource block updated', variant: 'success' });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update resource block',
        variant: 'error',
      });
    },
  });

  const cancelResourceBlock = useMutation({
    mutationFn: (id: string) =>
      resourcesApi.cancelResourceBlock(id, organizationId),
    onSuccess: (res) => {
      void invalidateAll();
      showToast({
        message: res?.message || 'Resource block cancelled',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to cancel resource block',
        variant: 'error',
      });
    },
  });

  const createMaintenanceLog = useMutation({
    mutationFn: (dto: MaintenanceMutationPayload) =>
      resourcesApi.createMaintenanceLog(dto, organizationId),
    onSuccess: (res) => {
      void invalidateAll();
      if (res?.resourceStatusUpdatedTo === 'under_maintenance') {
        showToast({
          message:
            'Maintenance logged and resource set to Under Maintenance',
          variant: 'success',
        });
      } else {
        showToast({
          message: 'Maintenance event logged successfully',
          variant: 'success',
        });
      }
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to log maintenance event',
        variant: 'error',
      });
    },
  });

  const updateMaintenanceLog = useMutation({
    mutationFn: ({
      id,
      dto,
    }: {
      id: string;
      dto: Partial<MaintenanceMutationPayload>;
    }) => resourcesApi.updateMaintenanceLog(id, dto, organizationId),
    onSuccess: (res) => {
      void invalidateAll();
      if (res?.resourceStatusUpdatedTo === 'active') {
        showToast({
          message: 'Maintenance completed and resource returned to Active',
          variant: 'success',
        });
      } else {
        showToast({
          message: 'Maintenance record updated',
          variant: 'success',
        });
      }
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message ||
          'Failed to update maintenance record',
        variant: 'error',
      });
    },
  });

  const updateMaintenanceStatus = useMutation({
    mutationFn: ({
      id,
      dto,
    }: {
      id: string;
      dto: {
        status: string;
        endDate?: string | null;
        reactivateResource?: boolean;
      };
    }) => resourcesApi.updateMaintenanceStatus(id, dto, organizationId),
    onSuccess: (res) => {
      void invalidateAll();
      if (res?.resourceStatusUpdatedTo === 'active') {
        showToast({
          message: 'Maintenance completed and resource reactivated',
          variant: 'success',
        });
      } else {
        showToast({
          message: 'Maintenance status updated',
          variant: 'success',
        });
      }
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message ||
          'Failed to update maintenance status',
        variant: 'error',
      });
    },
  });

  return {
    createResourceType,
    updateResourceType,
    updateResourceTypeStatus,
    deleteResourceType,
    createResource,
    bulkCreateResources,
    updateResource,
    updateResourceStatus,
    deleteResource,
    createResourceBlock,
    bulkCreateResourceBlocks,
    updateResourceBlock,
    cancelResourceBlock,
    createMaintenanceLog,
    updateMaintenanceLog,
    updateMaintenanceStatus,
  };
}
