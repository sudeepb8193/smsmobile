export interface NormalizedPageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface PaginatedLikeResponse<TItem> {
  data?: TItem[];
  items?: TItem[];
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
  };
  pagination?: {
    currentPage?: number;
    pageSize?: number;
    totalRecords?: number;
    totalPages?: number;
    hasNextPage?: boolean;
  };
}

/**
 * Normalizes backend pagination envelopes (`meta`, `pagination`, or flat fields)
 * into a single reliable metadata structure for infinite-scroll queries.
 */
export function extractPageMeta<TItem>(
  pageResult: PaginatedLikeResponse<TItem> | undefined,
  fallbackPage = 1,
): NormalizedPageMeta {
  if (!pageResult) {
    return {
      page: fallbackPage,
      limit: 10,
      total: 0,
      totalPages: 1,
      hasNextPage: false,
    };
  }

  const page =
    pageResult.pagination?.currentPage ??
    pageResult.meta?.page ??
    pageResult.page ??
    fallbackPage;

  const limit =
    pageResult.pagination?.pageSize ??
    pageResult.meta?.limit ??
    pageResult.limit ??
    10;

  const itemsCount = (pageResult.data ?? pageResult.items ?? []).length;

  const total =
    pageResult.pagination?.totalRecords ??
    pageResult.meta?.total ??
    pageResult.total ??
    itemsCount;

  const computedTotalPages = limit > 0 ? Math.max(1, Math.ceil(total / limit)) : 1;
  const totalPages =
    pageResult.pagination?.totalPages ??
    pageResult.meta?.totalPages ??
    pageResult.totalPages ??
    computedTotalPages;

  const hasNextPage =
    typeof pageResult.pagination?.hasNextPage === 'boolean'
      ? pageResult.pagination.hasNextPage
      : page < totalPages && itemsCount > 0;

  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, totalPages),
    hasNextPage,
  };
}

/**
 * Computes the next page parameter for TanStack Query `useInfiniteQuery`.
 */
export function getNextPageParamFromMeta<TItem>(
  lastPage: PaginatedLikeResponse<TItem>,
): number | undefined {
  const meta = extractPageMeta(lastPage);
  return meta.hasNextPage ? meta.page + 1 : undefined;
}

/**
 * Extracts items array from a page response (`data` or `items`).
 */
export function extractPageItems<TItem>(
  pageResult: PaginatedLikeResponse<TItem> | undefined,
): TItem[] {
  if (!pageResult) return [];
  if (Array.isArray(pageResult.data)) return pageResult.data;
  if (Array.isArray(pageResult.items)) return pageResult.items;
  return [];
}

/**
 * Flattens pages returned by `useInfiniteQuery` and deduplicates records by `id`
 * (or custom key extractor) to prevent duplicate-key warnings after mutations/refetches.
 */
export function flattenInfinitePages<TItem, TPage = PaginatedLikeResponse<TItem>>(
  pages: readonly TPage[] | undefined,
  options?: {
    extractItems?: (page: TPage) => TItem[];
    getItemId?: (item: TItem) => string | number | undefined;
  },
): TItem[] {
  if (!pages || pages.length === 0) return [];

  const getItems =
    options?.extractItems ??
    ((page: TPage) => extractPageItems(page as unknown as PaginatedLikeResponse<TItem>));

  const getId =
    options?.getItemId ??
    ((item: TItem) => {
      if (item && typeof item === 'object' && 'id' in item) {
        const candidate = (item as { id?: unknown }).id;
        if (typeof candidate === 'string' || typeof candidate === 'number') {
          return candidate;
        }
      }
      return undefined;
    });

  const seen = new Set<string | number>();
  const result: TItem[] = [];

  for (const page of pages) {
    for (const item of getItems(page)) {
      const id = getId(item);
      if (id !== undefined) {
        if (seen.has(id)) continue;
        seen.add(id);
      }
      result.push(item);
    }
  }

  return result;
}
