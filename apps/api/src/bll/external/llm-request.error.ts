/** Why an LLM request failed. Safe to log, unlike the request or the reply, which carry merchant names. */
export const LlmFailureReason = {
  Timeout: 'timeout',
  RateLimited: 'rate_limited',
  HttpError: 'http_error',
  Network: 'network',
  Blocked: 'blocked',
  InvalidResponse: 'invalid_response',
} as const;

export type LlmFailureReason = (typeof LlmFailureReason)[keyof typeof LlmFailureReason];

/** An LLM request that produced no usable answer. The message holds only the reason and the HTTP status. */
export class LlmRequestError extends Error {
  constructor(
    readonly reason: LlmFailureReason,
    readonly status?: number,
  ) {
    super(status === undefined ? `LLM request failed: ${reason}` : `LLM request failed: ${reason} (HTTP ${status})`);
    this.name = 'LlmRequestError';
  }
}
