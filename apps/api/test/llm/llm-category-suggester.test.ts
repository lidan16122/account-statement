import { describe, expect, it } from 'vitest';
import { LlmFailureReason, LlmRequestError } from '../../src/bll/external/llm-request.error.js';
import { LlmCategorySuggester, MAX_MERCHANTS_PER_REQUEST } from '../../src/bll/services/llm-category-suggester.service.js';
import { FakeLlmClient, HangingLlmClient, readSentMerchants, RecordingLogger } from './fake-llm-client.js';

const TIMEOUT_MS = 1_000;
const SHORT_TIMEOUT_MS = 20;

function replyFor(...categories: string[]) {
  return { categories: categories.map((category, index) => ({ id: index + 1, category })) };
}

/** An answer that fails the first time with the given error and replies after that. */
function failingOnce(error: Error, reply: () => unknown) {
  let calls = 0;
  return () => {
    calls += 1;
    if (calls === 1) {
      throw error;
    }
    return reply();
  };
}

async function failureOf(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => undefined,
    (rejection: unknown) => rejection,
  );
}

describe('LlmCategorySuggester', () => {
  it('sends the batch in one request and returns a suggestion per merchant', async () => {
    const client = new FakeLlmClient(() => replyFor('dining', 'unknown'));
    const suggester = new LlmCategorySuggester(client, TIMEOUT_MS, new RecordingLogger());
    const suggestions = await suggester.suggest(['גלריה טסט', 'test studio north']);
    expect(client.requests).toHaveLength(1);
    expect(readSentMerchants(client.requests[0]!).map((merchant) => merchant.name)).toEqual(['גלריה טסט', 'test studio north']);
    expect(suggestions).toEqual(new Map([['גלריה טסט', 'dining'], ['test studio north', 'unknown']]));
  });

  it('makes no request for an empty batch', async () => {
    const client = new FakeLlmClient(() => replyFor());
    const logger = new RecordingLogger();
    expect((await new LlmCategorySuggester(client, TIMEOUT_MS, logger).suggest([])).size).toBe(0);
    expect(client.requests).toHaveLength(0);
    expect(logger.lines).toEqual([]);
  });

  it(`splits more than ${MAX_MERCHANTS_PER_REQUEST} merchants into requests sent one after another`, async () => {
    const client = new FakeLlmClient((request) => replyFor(...readSentMerchants(request).map(() => 'dining')));
    const logger = new RecordingLogger();
    const merchants = Array.from({ length: MAX_MERCHANTS_PER_REQUEST + 10 }, (_unused, index) => `merchant ${index}`);
    const suggestions = await new LlmCategorySuggester(client, TIMEOUT_MS, logger).suggest(merchants);
    expect(client.requests.map((request) => readSentMerchants(request).length)).toEqual([MAX_MERCHANTS_PER_REQUEST, 10]);
    expect(readSentMerchants(client.requests[1]!)[0]).toEqual({ id: 1, name: `merchant ${MAX_MERCHANTS_PER_REQUEST}` });
    expect(suggestions.size).toBe(merchants.length);
    expect(suggestions.get(`merchant ${MAX_MERCHANTS_PER_REQUEST + 9}`)).toBe('dining');
    expect(logger.lines).toEqual([`LLM categorization: ${merchants.length} merchants sent in 2 requests, ${merchants.length} categorized, 0 unknown`]);
  });

  it('logs only how many merchants it sent, categorized and left unknown', async () => {
    const logger = new RecordingLogger();
    await new LlmCategorySuggester(new FakeLlmClient(() => replyFor('dining', 'unknown')), TIMEOUT_MS, logger).suggest(['גלריה טסט', 'סטודיו טסט']);
    expect(logger.lines).toEqual(['LLM categorization: 2 merchants sent in 1 request, 1 categorized, 1 unknown']);
  });

  it.each([
    ['a timeout', new LlmRequestError(LlmFailureReason.Timeout), 'timeout'],
    ['a server error', new LlmRequestError(LlmFailureReason.HttpError, 503), 'http_error (HTTP 503)'],
    ['a network failure', new LlmRequestError(LlmFailureReason.Network), 'network'],
    ['a malformed reply', new LlmRequestError(LlmFailureReason.InvalidResponse), 'invalid_response'],
  ])('tries once more after %s and answers when the second attempt passes', async (_case, error, reason) => {
    const client = new FakeLlmClient(failingOnce(error, () => replyFor('books')));
    const logger = new RecordingLogger();
    const suggestions = await new LlmCategorySuggester(client, TIMEOUT_MS, logger).suggest(['גלריה טסט']);
    expect(client.requests).toHaveLength(2);
    expect(suggestions.get('גלריה טסט')).toBe('books');
    expect(logger.lines).toEqual([`LLM categorization retrying: ${reason}`, 'LLM categorization: 1 merchant sent in 1 request, 1 categorized, 0 unknown']);
  });

  it('fails after the second attempt fails too, and logs only the reasons', async () => {
    const client = new FakeLlmClient(() => 'Sure! גלריה טסט is a gallery');
    const logger = new RecordingLogger();
    const error = await failureOf(new LlmCategorySuggester(client, TIMEOUT_MS, logger).suggest(['גלריה טסט']));
    expect(error).toBeInstanceOf(LlmRequestError);
    expect(client.requests).toHaveLength(2);
    expect(logger.lines).toEqual(['LLM categorization retrying: invalid_response', 'LLM categorization failed: invalid_response']);
  });

  it.each([
    ['a rate limit', new LlmRequestError(LlmFailureReason.RateLimited, 429), 'rate_limited (HTTP 429)'],
    ['a blocked prompt', new LlmRequestError(LlmFailureReason.Blocked), 'blocked'],
    ['an unexpected error', new Error('reply mentioned גלריה טסט'), 'unexpected_error'],
  ])('fails at once, without a second attempt, after %s', async (_case, thrown, reason) => {
    const client = new FakeLlmClient(failingOnce(thrown, () => replyFor('books')));
    const logger = new RecordingLogger();
    const error = await failureOf(new LlmCategorySuggester(client, TIMEOUT_MS, logger).suggest(['גלריה טסט']));
    expect(error).toBe(thrown);
    expect(client.requests).toHaveLength(1);
    expect(logger.lines).toEqual([`LLM categorization failed: ${reason}`]);
  });

  it('gives up on each attempt after the timeout, even when the client ignores the abort signal', async () => {
    const logger = new RecordingLogger();
    const error = await failureOf(new LlmCategorySuggester(new HangingLlmClient(), SHORT_TIMEOUT_MS, logger).suggest(['גלריה טסט']));
    expect(error).toMatchObject({ reason: 'timeout' });
    expect(logger.lines).toEqual(['LLM categorization retrying: timeout', 'LLM categorization failed: timeout']);
  });
});
