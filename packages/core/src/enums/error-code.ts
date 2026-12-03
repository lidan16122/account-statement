/**
 * Every error code the app returns. The API maps each one to an HTTP status and the web
 * app maps each one to a Hebrew message, so both import this single list.
 */
export const ErrorCode = {
  FileTooLarge: 'FILE_TOO_LARGE',
  UnsupportedFile: 'UNSUPPORTED_FILE',
  UnknownFormat: 'UNKNOWN_FORMAT',
  TotalsMismatch: 'TOTALS_MISMATCH',
  /** The LLM that categorizes the merchants could not answer, so no report was built. */
  CategorizationUnavailable: 'CATEGORIZATION_UNAVAILABLE',
  RateLimited: 'RATE_LIMITED',
  NotFound: 'NOT_FOUND',
  InternalError: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
