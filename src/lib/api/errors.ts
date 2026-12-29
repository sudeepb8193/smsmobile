import { isAxiosError, type AxiosError } from 'axios';
import type { ApiErrorResponse, NormalizedApiError } from '@/types';

export const ACCOUNT_BLOCKED_CODES = new Set([
  'ACCOUNT_DEACTIVATED',
  'ACCOUNT_SUSPENDED',
  'ACCOUNT_INACTIVE',
  'ACCOUNT_PENDING_INVITE',
  'ORGANISATION_INACTIVE',
]);

export class SmsApiError extends Error implements NormalizedApiError {
  public override readonly name = 'SmsApiError' as const;
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly dependencies?: unknown;
  public readonly isNetworkError: boolean;
  public readonly isTimeoutError: boolean;
  public readonly isAuthError: boolean;
  public readonly isForbidden: boolean;
  public readonly isRateLimited: boolean;

  constructor(params: Omit<NormalizedApiError, 'name'>) {
    super(params.message);
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.details = params.details;
    this.dependencies = params.dependencies;
    this.isNetworkError = params.isNetworkError;
    this.isTimeoutError = params.isTimeoutError;
    this.isAuthError = params.isAuthError;
    this.isForbidden = params.isForbidden;
    this.isRateLimited = params.isRateLimited;
  }
}

export function isSmsApiError(error: unknown): error is SmsApiError {
  return (
    error instanceof SmsApiError ||
    (typeof error === 'object' &&
      error !== null &&
      (error as { name?: string }).name === 'SmsApiError')
  );
}

function extractMessageFromDetails(details: unknown): string | null {
  if (Array.isArray(details)) {
    const strings = details.filter((item): item is string => typeof item === 'string');
    return strings.length > 0 ? strings.join(', ') : null;
  }
  if (typeof details === 'string' && details.trim()) {
    return details;
  }
  return null;
}

export function normalizeApiError(error: unknown): SmsApiError {
  if (isSmsApiError(error)) {
    return error;
  }

  if (isAxiosError(error)) {
    const axiosErr = error as AxiosError<Partial<ApiErrorResponse> & { code?: string; message?: string }>;
    const statusCode = axiosErr.response?.status ?? 0;
    const body = axiosErr.response?.data;

    if (!axiosErr.response) {
      const isTimeout =
        axiosErr.code === 'ECONNABORTED' ||
        axiosErr.code === 'ETIMEDOUT' ||
        axiosErr.message.toLowerCase().includes('timeout');

      return new SmsApiError({
        message: isTimeout
          ? 'Request timed out. Please check your connection and try again.'
          : 'Unable to connect to the server. Please check your internet connection.',
        statusCode: 0,
        code: isTimeout ? 'TIMEOUT_ERROR' : 'NETWORK_ERROR',
        isNetworkError: !isTimeout,
        isTimeoutError: isTimeout,
        isAuthError: false,
        isForbidden: false,
        isRateLimited: false,
      });
    }

    const code =
      body?.error?.code ||
      body?.code ||
      (statusCode === 401
        ? 'UNAUTHORIZED'
        : statusCode === 403
          ? 'FORBIDDEN'
          : statusCode === 429
            ? 'RATE_LIMIT_EXCEEDED'
            : 'SERVER_ERROR');

    const rawError = body?.error as (Record<string, unknown> & { details?: unknown; alternatives?: unknown }) | undefined;
    const details =
      rawError?.details ??
      (rawError?.alternatives ? { alternatives: rawError.alternatives } : undefined);
    const detailsMsg = extractMessageFromDetails(details);
    const baseMsg =
      body?.error?.message ||
      body?.message ||
      axiosErr.message ||
      'An unexpected server error occurred';

    const message =
      detailsMsg && baseMsg && detailsMsg !== baseMsg
        ? `${baseMsg}: ${detailsMsg}`
        : detailsMsg || baseMsg;

    return new SmsApiError({
      message,
      statusCode,
      code,
      details,
      dependencies: body?.error?.dependencies,
      isNetworkError: false,
      isTimeoutError: false,
      isAuthError: statusCode === 401,
      isForbidden: statusCode === 403,
      isRateLimited: statusCode === 429,
    });
  }

  if (error instanceof Error) {
    return new SmsApiError({
      message: error.message || 'An unexpected error occurred',
      statusCode: 0,
      code: 'UNKNOWN_ERROR',
      isNetworkError: false,
      isTimeoutError: false,
      isAuthError: false,
      isForbidden: false,
      isRateLimited: false,
    });
  }

  return new SmsApiError({
    message: 'An unexpected error occurred',
    statusCode: 0,
    code: 'UNKNOWN_ERROR',
    isNetworkError: false,
    isTimeoutError: false,
    isAuthError: false,
    isForbidden: false,
    isRateLimited: false,
  });
}
