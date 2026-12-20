import { AxiosError, AxiosHeaders } from 'axios';
import { normalizeApiError } from '@/lib/api/errors';

function buildAxiosError(params: {
  status?: number;
  data?: unknown;
  code?: string;
  message?: string;
}): AxiosError {
  const headers = new AxiosHeaders();
  const config = { headers };
  if (params.status === undefined) {
    return new AxiosError(
      params.message ?? 'Network Error',
      params.code ?? 'ERR_NETWORK',
      config,
    );
  }
  return new AxiosError(
    params.message ?? 'Request failed',
    params.code ?? 'ERR_BAD_REQUEST',
    config,
    undefined,
    {
      status: params.status,
      statusText: 'Error',
      headers,
      config,
      data: params.data,
    },
  );
}

describe('API Error Handling', () => {
  it('normalizes network connectivity failures', () => {
    const err = normalizeApiError(buildAxiosError({ message: 'Network Error', code: 'ERR_NETWORK' }));
    expect(err.isNetworkError).toBe(true);
    expect(err.isTimeoutError).toBe(false);
    expect(err.code).toBe('NETWORK_ERROR');
    expect(err.statusCode).toBe(0);
  });

  it('normalizes request timeout errors', () => {
    const err = normalizeApiError(
      buildAxiosError({ message: 'timeout of 15000ms exceeded', code: 'ECONNABORTED' }),
    );
    expect(err.isTimeoutError).toBe(true);
    expect(err.isNetworkError).toBe(false);
    expect(err.code).toBe('TIMEOUT_ERROR');
  });

  it('normalizes NestJS HttpExceptionFilter error payloads with validation details', () => {
    const err = normalizeApiError(
      buildAxiosError({
        status: 400,
        data: {
          success: false,
          statusCode: 400,
          message: 'Validation failed',
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            details: ['email must be an email', 'password is too short'],
          },
        },
      }),
    );

    expect(err.statusCode).toBe(400);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.message).toBe('Validation failed: email must be an email, password is too short');
  });

  it('flags 401 auth errors, 403 forbidden, and 429 rate limits accurately', () => {
    const authErr = normalizeApiError(
      buildAxiosError({
        status: 401,
        data: { success: false, error: { code: 'ACCOUNT_DEACTIVATED', message: 'Deactivated' } },
      }),
    );
    expect(authErr.isAuthError).toBe(true);
    expect(authErr.code).toBe('ACCOUNT_DEACTIVATED');

    const forbiddenErr = normalizeApiError(
      buildAxiosError({
        status: 403,
        data: { success: false, error: { code: 'FORBIDDEN', message: 'Denied' } },
      }),
    );
    expect(forbiddenErr.isForbidden).toBe(true);

    const rateErr = normalizeApiError(buildAxiosError({ status: 429, data: {} }));
    expect(rateErr.isRateLimited).toBe(true);
    expect(rateErr.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});
