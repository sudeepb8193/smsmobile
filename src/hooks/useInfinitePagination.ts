import { useCallback, useMemo } from 'react';
import {
  useInfiniteQuery,
  type InfiniteData,
  type QueryKey,
} from '@tanstack/react-query';
import {
  extractPageItems,
  extractPageMeta,
  flattenInfinitePages,
  getNextPageParamFromMeta,
  type NormalizedPageMeta,
  type PaginatedLikeResponse,
} from '@/lib/query/pagination';

export interface UseInfinitePaginationOptions<
  TItem,
  TPage extends PaginatedLikeResponse<TItem> = PaginatedLikeResponse<TItem>,
> {
  queryKey: QueryKey;
  queryFn: (pageParam: number) => Promise<TPage>;
  enabled?: boolean;
  staleTime?: number;
  initialPageParam?: number;
  extractItems?: (page: TPage) => TItem[];
  extractMeta?: (page: TPage) => NormalizedPageMeta;
  getItemId?: (item: TItem) => string | number | undefined;
}

export interface UseInfinitePaginationResult<
  TItem,
  TPage extends PaginatedLikeResponse<TItem> = PaginatedLikeResponse<TItem>,
> {
  items: TItem[];
  total: number;
  totalPages: number;
  currentPage: number;
  hasNextPage: boolean;
  isLoading: boolean;
  isFetching: boolean;
  isFetchingNextPage: boolean;
  isRefetching: boolean;
  isError: boolean;
  isFetchNextPageError: boolean;
  error: unknown;
  loadMore: () => void;
  refresh: () => void;
  retryNextPage: () => void;
  refetch: () => Promise<unknown>;
  data: InfiniteData<TPage, number> | undefined;
}

/**
 * Reusable infinite-scroll pagination hook powered by TanStack Query `useInfiniteQuery`.
 * Handles page deduplication, guarded `loadMore`, pull-to-refresh, and inline next-page retries.
 */
export function useInfinitePagination<
  TItem,
  TPage extends PaginatedLikeResponse<TItem> = PaginatedLikeResponse<TItem>,
>({
  queryKey,
  queryFn,
  enabled = true,
  staleTime = 30 * 1000,
  initialPageParam = 1,
  extractItems,
  extractMeta,
  getItemId,
}: UseInfinitePaginationOptions<TItem, TPage>): UseInfinitePaginationResult<TItem, TPage> {
  const query = useInfiniteQuery<TPage, Error, InfiniteData<TPage, number>, QueryKey, number>({
    queryKey,
    queryFn: ({ pageParam }) => queryFn(pageParam),
    initialPageParam,
    getNextPageParam: (lastPage) => {
      if (extractMeta) {
        const meta = extractMeta(lastPage);
        return meta.hasNextPage ? meta.page + 1 : undefined;
      }
      return getNextPageParamFromMeta(lastPage);
    },
    enabled,
    staleTime,
  });

  const pages = query.data?.pages;

  const items = useMemo(
    () =>
      flattenInfinitePages(pages, {
        extractItems: extractItems ?? ((page) => extractPageItems(page)),
        getItemId,
      }),
    [pages, extractItems, getItemId],
  );

  const summary = useMemo(() => {
    const lastPage = pages && pages.length > 0 ? pages[pages.length - 1] : undefined;
    if (!lastPage || !pages) {
      return {
        total: 0,
        totalPages: 1,
        currentPage: initialPageParam,
      };
    }
    const meta = extractMeta ? extractMeta(lastPage) : extractPageMeta(lastPage, pages.length);
    return {
      total: Math.max(meta.total, items.length),
      totalPages: meta.totalPages,
      currentPage: meta.page,
    };
  }, [pages, extractMeta, initialPageParam, items.length]);

  const {
    hasNextPage,
    isLoading,
    isFetching,
    isFetchingNextPage,
    isRefetching,
    isError,
    isFetchNextPageError,
    error,
    fetchNextPage,
    refetch,
  } = query;

  const loadMore = useCallback(() => {
    if (!hasNextPage || isFetchingNextPage || isLoading || isFetchNextPageError) {
      return;
    }
    void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, isLoading, isFetchNextPageError, fetchNextPage]);

  const retryNextPage = useCallback(() => {
    if (isFetchingNextPage) return;
    void fetchNextPage();
  }, [isFetchingNextPage, fetchNextPage]);

  const refresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  return {
    items,
    total: summary.total,
    totalPages: summary.totalPages,
    currentPage: summary.currentPage,
    hasNextPage: Boolean(hasNextPage),
    isLoading,
    isFetching,
    isFetchingNextPage,
    isRefetching: isRefetching && !isFetchingNextPage,
    isError: isError && items.length === 0,
    isFetchNextPageError,
    error,
    loadMore,
    refresh,
    retryNextPage,
    refetch,
    data: query.data,
  };
}
