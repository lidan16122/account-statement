import { Logger, type LoggerService } from '@nestjs/common';
import { UNKNOWN_CATEGORY_SUGGESTION, type CategorySuggester, type CategorySuggestion } from '@statement/core';
import { LlmFailureReason, LlmRequestError } from '../external/llm-request.error.js';
import type { LlmClient } from '../interfaces/llm-client.js';
import { buildCategoryPrompt } from './category-prompt.js';
import { parseCategorySuggestions } from './category-suggestion.parser.js';

/** A month rarely has this many distinct merchants, so one request covers almost every upload. */
export const MAX_MERCHANTS_PER_REQUEST = 200;
const UNEXPECTED_FAILURE = 'unexpected_error';

/**
 * Failures worth one more attempt, because the next one may well pass. A rate limit or a blocked
 * prompt will not change a moment later, so those fail at once.
 */
const RETRYABLE_REASONS: ReadonlySet<LlmFailureReason> = new Set([
  LlmFailureReason.Timeout,
  LlmFailureReason.HttpError,
  LlmFailureReason.Network,
  LlmFailureReason.InvalidResponse,
]);

/** The part of a logger the suggester uses, so tests can record its lines. */
export type SuggesterLogger = Pick<LoggerService, 'log' | 'warn'>;

/**
 * CategorySuggester over an LLM: every distinct merchant of the upload, in one request (more only
 * past MAX_MERCHANTS_PER_REQUEST). A failure that may pass gets one more attempt; after that the
 * error propagates and the upload gets no report. Logs counts and failure reasons only, never names.
 */
export class LlmCategorySuggester implements CategorySuggester {
  constructor(
    private readonly client: LlmClient,
    private readonly timeoutMs: number,
    private readonly logger: SuggesterLogger = new Logger(LlmCategorySuggester.name),
  ) {}

  async suggest(merchants: readonly string[]): Promise<ReadonlyMap<string, CategorySuggestion>> {
    const batches = toBatches(merchants);
    const suggestions = new Map<string, CategorySuggestion>();
    try {
      for (const batch of batches) {
        for (const [merchant, suggestion] of await this.suggestBatch(batch)) {
          suggestions.set(merchant, suggestion);
        }
      }
    } catch (error) {
      this.logger.warn(`LLM categorization failed: ${describeFailure(error)}`);
      throw error;
    }
    if (batches.length > 0) {
      this.logger.log(describeResult(merchants.length, batches.length, suggestions));
    }
    return suggestions;
  }

  /** One batch, with a second attempt after a failure that may pass. */
  private async suggestBatch(batch: readonly string[]): Promise<Map<string, CategorySuggestion>> {
    try {
      return await this.attempt(batch);
    } catch (error) {
      if (!isRetryable(error)) {
        throw error;
      }
      this.logger.warn(`LLM categorization retrying: ${describeFailure(error)}`);
      return await this.attempt(batch);
    }
  }

  private async attempt(batch: readonly string[]): Promise<Map<string, CategorySuggestion>> {
    return parseCategorySuggestions(await this.requestReply(batch), batch);
  }

  /** The client's reply, or a timeout error once the time is up, even if the client ignores the signal. */
  private async requestReply(batch: readonly string[]): Promise<unknown> {
    const signal = AbortSignal.timeout(this.timeoutMs);
    return Promise.race([this.client.completeJson(buildCategoryPrompt(batch), signal), rejectOnAbort(signal)]);
  }
}

function toBatches(merchants: readonly string[]): string[][] {
  const batches: string[][] = [];
  for (let start = 0; start < merchants.length; start += MAX_MERCHANTS_PER_REQUEST) {
    batches.push(merchants.slice(start, start + MAX_MERCHANTS_PER_REQUEST));
  }
  return batches;
}

function rejectOnAbort(signal: AbortSignal): Promise<never> {
  return new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => {
      reject(new LlmRequestError(LlmFailureReason.Timeout));
    }, { once: true });
  });
}

function isRetryable(error: unknown): boolean {
  return error instanceof LlmRequestError && RETRYABLE_REASONS.has(error.reason);
}

/** Counts only: how many merchants went out, in how many requests, and how many came back placed. */
function describeResult(sent: number, requests: number, suggestions: ReadonlyMap<string, CategorySuggestion>): string {
  const unknown = [...suggestions.values()].filter((suggestion) => suggestion === UNKNOWN_CATEGORY_SUGGESTION).length;
  return `LLM categorization: ${countOf(sent, 'merchant')} sent in ${countOf(requests, 'request')}, ${suggestions.size - unknown} categorized, ${unknown} unknown`;
}

function countOf(count: number, noun: string): string {
  return count === 1 ? `1 ${noun}` : `${count} ${noun}s`;
}

/** A loggable reason; never the error message of an unknown error, which could quote the reply. */
function describeFailure(error: unknown): string {
  if (!(error instanceof LlmRequestError)) {
    return UNEXPECTED_FAILURE;
  }
  return error.status === undefined ? error.reason : `${error.reason} (HTTP ${error.status})`;
}
