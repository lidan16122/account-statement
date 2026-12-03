import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { ApiError, NETWORK_ERROR, toApiError } from './api.error.ts';

function axiosErrorWith(status: number, data: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() };
  const response: AxiosResponse = { status, statusText: '', data, headers: {}, config };
  return new AxiosError('failed', AxiosError.ERR_BAD_RESPONSE, config, undefined, response);
}

describe('toApiError', () => {
  it('reads the code from a JSON error body that arrived as text', () => {
    const error = toApiError(axiosErrorWith(422, JSON.stringify({ status: 422, code: 'TOTALS_MISMATCH', message: 'x' })));
    expect(error).toMatchObject({ status: 422, code: 'TOTALS_MISMATCH' });
  });

  it('reads the code from an already parsed body', () => {
    expect(toApiError(axiosErrorWith(413, { code: 'FILE_TOO_LARGE' })).code).toBe('FILE_TOO_LARGE');
  });

  it('keeps the code of a categorization failure, so the page can say to try again', () => {
    const error = toApiError(axiosErrorWith(503, JSON.stringify({ status: 503, code: 'CATEGORIZATION_UNAVAILABLE', message: 'x' })));
    expect(error).toMatchObject({ status: 503, code: 'CATEGORIZATION_UNAVAILABLE' });
  });

  it('falls back to INTERNAL_ERROR for unknown codes and non-JSON bodies', () => {
    expect(toApiError(axiosErrorWith(500, { code: 'SOMETHING_ELSE' })).code).toBe('INTERNAL_ERROR');
    expect(toApiError(axiosErrorWith(502, '<html>bad gateway</html>')).code).toBe('INTERNAL_ERROR');
  });

  it('reports a request with no response as a network error', () => {
    expect(toApiError(new AxiosError('offline', AxiosError.ERR_NETWORK))).toMatchObject({ status: 0, code: NETWORK_ERROR });
    expect(toApiError(new TypeError('boom')).code).toBe(NETWORK_ERROR);
  });

  it('passes an ApiError through unchanged', () => {
    const original = new ApiError(429, 'RATE_LIMITED', 'slow down');
    expect(toApiError(original)).toBe(original);
  });
});
