import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryKey,
} from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/queryKeys';
import { useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { serviceCategoryApi } from '../api/serviceCategory.api';
import type {
  CategoryStatus,
  CategoryTreeQuery,
  CategoryTreeResponse,
  CreateCategoryPayload,
  ReorderCategoryItem,
  ServiceCategoryRecord,
  UpdateBranchSettingsPayload,
  UpdateCategoryMediaPayload,
  UpdateCategoryPayload,
  UploadCategoryMediaJsonPayload,
} from '../types';

export const DEFAULT_CATEGORY_PAGE_LIMIT = 10;

export function useInfiniteCategoryTreeQuery(
  params: Omit<CategoryTreeQuery, 'page'> & { enabled?: boolean } = {},
) {
  const {
    organizationId,
    branchId,
    includeInactive = true,
    status = 'all',
    search = '',
    limit = DEFAULT_CATEGORY_PAGE_LIMIT,
    enabled = true,
  } = params;

  return useInfiniteQuery({
    queryKey: queryKeys.serviceCategories.tree(organizationId, branchId, {
      includeInactive,
      status,
      search,
      limit,
      mode: 'infinite',
    }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      serviceCategoryApi.fetchCategoryTree({
        organizationId,
        branchId,
        includeInactive,
        status,
        search,
        page: Number(pageParam) || 1,
        limit,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.meta?.hasNextPage ? lastPage.meta.page + 1 : undefined,
    enabled: Boolean(enabled),
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  });
}

export function useAllCategoriesQuery(
  params: Pick<CategoryTreeQuery, 'organizationId' | 'branchId' | 'includeInactive'> & {
    enabled?: boolean;
  } = {},
) {
  const {
    organizationId,
    branchId,
    includeInactive = true,
    enabled = true,
  } = params;

  return useQuery({
    queryKey: queryKeys.serviceCategories.tree(organizationId, branchId, {
      includeInactive,
      limit: 100,
      mode: 'all',
    }),
    queryFn: async () => {
      const res = await serviceCategoryApi.fetchCategoryTree({
        organizationId,
        branchId,
        includeInactive,
        page: 1,
        limit: 100,
      });
      return res.items;
    },
    enabled: Boolean(enabled),
    staleTime: 60 * 1000,
  });
}

export function useCategoryDetailQuery(
  id?: string | null,
  options: { organizationId?: string | null; enabled?: boolean } = {},
) {
  const { organizationId, enabled = true } = options;
  return useQuery({
    queryKey: queryKeys.serviceCategories.detail(organizationId, id),
    queryFn: () => serviceCategoryApi.fetchCategoryById(id!, { organizationId }),
    enabled: Boolean(enabled && id),
    staleTime: 60 * 1000,
  });
}

function patchCategoryNode(
  node: ServiceCategoryRecord,
  id: string,
  status: CategoryStatus,
): ServiceCategoryRecord {
  return {
    ...node,
    status: node.id === id ? status : node.status,
    children: (node.children ?? []).map((child) =>
      patchCategoryNode(child, id, status),
    ),
  };
}

export function useServiceCategoryMutations(organizationId?: string | null) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const invalidateCategories = async () => {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.serviceCategories.all,
    });
  };

  const createCategory = useMutation({
    mutationFn: (payload: CreateCategoryPayload) =>
      serviceCategoryApi.createCategory(payload, { organizationId }),
    onSuccess: async (data) => {
      await invalidateCategories();
      showToast({
        message: `Category "${data.name}" created successfully`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to create category',
        variant: 'error',
      });
    },
  });

  const updateCategory = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCategoryPayload }) =>
      serviceCategoryApi.updateCategory(id, data, { organizationId }),
    onSuccess: async (data) => {
      await invalidateCategories();
      showToast({
        message: `Category "${data.name}" updated successfully`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to update category',
        variant: 'error',
      });
    },
  });

  const updateCategoryStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: CategoryStatus }) =>
      serviceCategoryApi.updateCategoryStatus(id, status, { organizationId }),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({
        queryKey: queryKeys.serviceCategories.all,
      });
      const previousSnapshots = queryClient.getQueriesData<unknown>({
        queryKey: queryKeys.serviceCategories.all,
      });

      queryClient.setQueriesData<unknown>(
        { queryKey: queryKeys.serviceCategories.all },
        (old: unknown) => {
          if (!old) return old;
          if (Array.isArray(old)) {
            return (old as ServiceCategoryRecord[]).map((node) =>
              patchCategoryNode(node, id, status),
            );
          }
          const maybeInfinite = old as InfiniteData<CategoryTreeResponse>;
          if (Array.isArray(maybeInfinite.pages)) {
            return {
              ...maybeInfinite,
              pages: maybeInfinite.pages.map((page) => ({
                ...page,
                items: (page.items ?? []).map((node) =>
                  patchCategoryNode(node, id, status),
                ),
              })),
            };
          }
          const maybeSingle = old as CategoryTreeResponse;
          if (Array.isArray(maybeSingle.items)) {
            return {
              ...maybeSingle,
              items: maybeSingle.items.map((node) =>
                patchCategoryNode(node, id, status),
              ),
            };
          }
          return old;
        },
      );

      return { previousSnapshots };
    },
    onSuccess: (res) => {
      showToast({
        message: res?.message || 'Category status updated',
        variant: 'success',
      });
    },
    onError: (err, _variables, context) => {
      if (context?.previousSnapshots) {
        for (const [key, data] of context.previousSnapshots as [
          QueryKey,
          unknown,
        ][]) {
          queryClient.setQueryData(key, data);
        }
      }
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update category status',
        variant: 'error',
      });
    },
    onSettled: async () => {
      await invalidateCategories();
    },
  });

  const deleteCategory = useMutation({
    mutationFn: (id: string) =>
      serviceCategoryApi.deleteCategory(id, { organizationId }),
    onSuccess: async (res) => {
      await invalidateCategories();
      showToast({
        message: res?.message || 'Category deleted successfully',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message: normalizeApiError(err).message || 'Failed to delete category',
        variant: 'error',
      });
    },
  });

  const reorderCategories = useMutation({
    mutationFn: (items: ReorderCategoryItem[]) =>
      serviceCategoryApi.reorderCategories(items, { organizationId }),
    onSuccess: async () => {
      await invalidateCategories();
      showToast({ message: 'Category order saved', variant: 'success' });
    },
    onError: async (err) => {
      await invalidateCategories();
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to save category order',
        variant: 'error',
      });
    },
  });

  const updateBranchSettings = useMutation({
    mutationFn: ({
      categoryId,
      branchId,
      data,
    }: {
      categoryId: string;
      branchId: string;
      data: UpdateBranchSettingsPayload;
    }) =>
      serviceCategoryApi.updateBranchSettings(categoryId, branchId, data, {
        organizationId,
      }),
    onSuccess: async (res) => {
      await invalidateCategories();
      showToast({
        message: res?.message || 'Branch visibility updated',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update branch settings',
        variant: 'error',
      });
    },
  });

  const uploadCategoryMedia = useMutation({
    mutationFn: ({
      categoryId,
      payload,
    }: {
      categoryId: string;
      payload: FormData | UploadCategoryMediaJsonPayload;
    }) =>
      serviceCategoryApi.uploadCategoryMedia(categoryId, payload, {
        organizationId,
      }),
    onSuccess: async () => {
      await invalidateCategories();
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to upload category media',
        variant: 'error',
      });
    },
  });

  const updateCategoryMedia = useMutation({
    mutationFn: ({
      categoryId,
      mediaId,
      data,
    }: {
      categoryId: string;
      mediaId: string;
      data: UpdateCategoryMediaPayload;
    }) =>
      serviceCategoryApi.updateCategoryMedia(categoryId, mediaId, data, {
        organizationId,
      }),
    onSuccess: async () => {
      await invalidateCategories();
      showToast({ message: 'Media details updated', variant: 'success' });
    },
    onError: (err) => {
      showToast({
        message:
          normalizeApiError(err).message || 'Failed to update media details',
        variant: 'error',
      });
    },
  });

  const deleteCategoryMedia = useMutation({
    mutationFn: ({ categoryId, mediaId }: { categoryId: string; mediaId: string }) =>
      serviceCategoryApi.deleteCategoryMedia(categoryId, mediaId, {
        organizationId,
      }),
    onSuccess: async (res) => {
      await invalidateCategories();
      showToast({
        message: res?.message || 'Media removed successfully',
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

  return {
    createCategory,
    updateCategory,
    updateCategoryStatus,
    deleteCategory,
    reorderCategories,
    updateBranchSettings,
    uploadCategoryMedia,
    updateCategoryMedia,
    deleteCategoryMedia,
    invalidateCategories,
  };
}
