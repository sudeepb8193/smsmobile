export interface ApiSuccessResponse<T = unknown> {
  success: true;
  statusCode: number;
  message: string;
  data: T;
}

export interface ApiErrorDetail {
  code: string;
  message: string;
  details?: string[] | Record<string, unknown> | string;
  requiredPermission?: string;
  requiredAnyPermissions?: string[];
  targetBranchId?: string | null;
  dependencies?: unknown;
  [key: string]: unknown;
}

export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  error: ApiErrorDetail;
}

export interface PaginationMeta {
  currentPage: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  pagination: PaginationMeta;
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface NormalizedApiError {
  name: 'SmsApiError';
  message: string;
  statusCode: number;
  code: string;
  details?: unknown;
  dependencies?: unknown;
  isNetworkError: boolean;
  isTimeoutError: boolean;
  isAuthError: boolean;
  isForbidden: boolean;
  isRateLimited: boolean;
}
