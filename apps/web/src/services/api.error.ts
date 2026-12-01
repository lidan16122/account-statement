import { ErrorCode } from '@statement/core/contracts';
import { isAxiosError } from 'axios';

/** The browser could not reach the API at all (offline, DNS, timeout). Client-side only. */
export const NETWORK_ERROR = 'NETWORK_ERROR';

/** Every code the web app can show a message for: the API's codes plus the network failure. */
export type ApiErrorCode = ErrorCode | typeof NETWORK_ERROR;

const NO_RESPONSE_STATUS = 0;
const KNOWN_CODES: ReadonlySet<string> = new Set(Object.values(ErrorCode));

/** A failed API call, normalized so nothing above the services layer handles an Axios error. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Normalize any failure into an ApiError. The API answers errors as JSON `{status, code,
 * message}`; the body arrives as text because report requests ask for text.
 */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  if (!isAxiosError(error) || !error.response) {
    return new ApiError(NO_RESPONSE_STATUS, NETWORK_ERROR, 'no response from the API');
  }
  const { status } = error.response;
  const body: unknown = error.response.data;
  return new ApiError(status, readErrorCode(body), `API answered ${status}`);
}

function readErrorCode(body: unknown): ErrorCode {
  const parsed = typeof body === 'string' ? parseJson(body) : body;
  const code = (parsed as { code?: unknown } | null)?.code;
  return typeof code === 'string' && KNOWN_CODES.has(code) ? (code as ErrorCode) : ErrorCode.InternalError;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
