import { describe, expect, it, vi } from 'vitest';
import { GeminiClient, type FetchFunction } from '../../src/bll/external/gemini.client.js';
import { LlmRequestError } from '../../src/bll/external/llm-request.error.js';
import { buildCategoryPrompt } from '../../src/bll/services/category-prompt.js';

const API_KEY = 'test-gemini-key';
const MODEL = 'gemini-3.5-flash-lite';
const REQUEST = buildCategoryPrompt(['גלריה טסט']);

function geminiReply(parts: object[]): Response {
  return Response.json({ candidates: [{ content: { role: 'model', parts }, finishReason: 'STOP' }] });
}

function clientAnswering(answer: () => Response) {
  const fetchFunction = vi.fn<FetchFunction>(async () => answer());
  return { client: new GeminiClient({ apiKey: API_KEY, model: MODEL }, fetchFunction), fetchFunction };
}

async function failureOf(promise: Promise<unknown>): Promise<LlmRequestError> {
  const error: unknown = await promise.then(
    () => undefined,
    (rejection: unknown) => rejection,
  );
  expect(error).toBeInstanceOf(LlmRequestError);
  return error as LlmRequestError;
}

describe('GeminiClient', () => {
  it('posts one generateContent request with the key in a header and a JSON-only reply at temperature 0', async () => {
    const { client, fetchFunction } = clientAnswering(() => geminiReply([{ text: '{"categories":[]}' }]));
    const signal = new AbortController().signal;
    await client.completeJson(REQUEST, signal);

    expect(fetchFunction).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFunction.mock.calls[0]!;
    expect(url).toBe(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`);
    expect(url).not.toContain(API_KEY);
    expect(init).toMatchObject({ method: 'POST', signal, headers: { 'x-goog-api-key': API_KEY, 'content-type': 'application/json' } });
    expect(JSON.parse(init?.body as string)).toEqual({
      systemInstruction: { parts: [{ text: REQUEST.systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: REQUEST.userPrompt }] }],
      generationConfig: { temperature: 0, responseMimeType: 'application/json', responseJsonSchema: REQUEST.responseSchema },
    });
  });

  it('returns the parsed JSON of the reply text, without thought parts', async () => {
    const { client } = clientAnswering(() =>
      geminiReply([{ text: 'thinking about it', thought: true }, { text: '{"categories":[{"id":1,' }, { text: '"category":"leisure"}]}' }]),
    );
    expect(await client.completeJson(REQUEST, new AbortController().signal)).toEqual({ categories: [{ id: 1, category: 'leisure' }] });
  });

  it.each([
    ['a rate limit', () => new Response('{}', { status: 429 }), 'rate_limited', 429],
    ['a server error', () => new Response('{}', { status: 503 }), 'http_error', 503],
    ['a blocked prompt', () => Response.json({ promptFeedback: { blockReason: 'SAFETY' } }), 'blocked', undefined],
    ['a reply without candidates', () => Response.json({ candidates: [] }), 'invalid_response', undefined],
    ['a reply whose text is not JSON', () => geminiReply([{ text: 'Sure! Here are the categories' }]), 'invalid_response', undefined],
    ['a body that is not JSON', () => new Response('<html>', { status: 200 }), 'invalid_response', undefined],
  ])('turns %s into an LlmRequestError', async (_case, answer, reason, status) => {
    const { client } = clientAnswering(answer);
    const error = await failureOf(client.completeJson(REQUEST, new AbortController().signal));
    expect(error).toMatchObject({ reason, status });
  });

  it('reports a network failure, and a timeout when the signal was aborted', async () => {
    const failingFetch = vi.fn<FetchFunction>(async () => {
      throw new TypeError('fetch failed');
    });
    const client = new GeminiClient({ apiKey: API_KEY, model: MODEL }, failingFetch);
    expect(await failureOf(client.completeJson(REQUEST, new AbortController().signal))).toMatchObject({ reason: 'network' });
    expect(await failureOf(client.completeJson(REQUEST, AbortSignal.abort()))).toMatchObject({ reason: 'timeout' });
  });

  it('never puts the key or the reply into the error message', async () => {
    const { client } = clientAnswering(() => geminiReply([{ text: 'גלריה טסט is a gallery' }]));
    const error = await failureOf(client.completeJson(REQUEST, new AbortController().signal));
    expect(error.message).toBe('LLM request failed: invalid_response');
  });
});
