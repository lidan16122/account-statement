import type { LlmClient, LlmJsonRequest } from '../interfaces/llm-client.js';
import { LlmFailureReason, LlmRequestError } from './llm-request.error.js';

const GEMINI_MODELS_URL = 'https://generativelanguage.googleapis.com/v1beta/models/';
const GENERATE_CONTENT_ACTION = ':generateContent';
/** The key travels in a header, never in the URL, so it cannot leak into proxy or access logs. */
const API_KEY_HEADER = 'x-goog-api-key';
const JSON_CONTENT_TYPE = 'application/json';
const USER_ROLE = 'user';
/** Categorization should be repeatable: the same names get the same answers. */
const TEMPERATURE = 0;
const HTTP_TOO_MANY_REQUESTS = 429;

export interface GeminiClientOptions {
  readonly apiKey: string;
  readonly model: string;
}

/** The fetch signature, injected so tests never reach the network. */
export type FetchFunction = typeof fetch;

/** LlmClient over the Gemini API's generateContent endpoint, which the free tier serves. */
export class GeminiClient implements LlmClient {
  private readonly url: string;

  constructor(
    private readonly options: GeminiClientOptions,
    private readonly fetchFunction: FetchFunction = fetch,
  ) {
    this.url = `${GEMINI_MODELS_URL}${encodeURIComponent(options.model)}${GENERATE_CONTENT_ACTION}`;
  }

  async completeJson(request: LlmJsonRequest, signal: AbortSignal): Promise<unknown> {
    const response = await this.post(request, signal);
    if (!response.ok) {
      const reason = response.status === HTTP_TOO_MANY_REQUESTS ? LlmFailureReason.RateLimited : LlmFailureReason.HttpError;
      throw new LlmRequestError(reason, response.status);
    }
    return parseReplyJson(extractReplyText(await readBody(response, signal)));
  }

  private async post(request: LlmJsonRequest, signal: AbortSignal): Promise<Response> {
    try {
      return await this.fetchFunction(this.url, {
        method: 'POST',
        headers: { [API_KEY_HEADER]: this.options.apiKey, 'content-type': JSON_CONTENT_TYPE },
        body: JSON.stringify(buildRequestBody(request)),
        signal,
      });
    } catch {
      throw new LlmRequestError(signal.aborted ? LlmFailureReason.Timeout : LlmFailureReason.Network);
    }
  }
}

/** The generateContent body: the instructions, the merchant list, and a JSON-only reply at temperature 0. */
function buildRequestBody(request: LlmJsonRequest): object {
  return {
    systemInstruction: { parts: [{ text: request.systemPrompt }] },
    contents: [{ role: USER_ROLE, parts: [{ text: request.userPrompt }] }],
    generationConfig: {
      temperature: TEMPERATURE,
      responseMimeType: JSON_CONTENT_TYPE,
      responseJsonSchema: request.responseSchema,
    },
  };
}

async function readBody(response: Response, signal: AbortSignal): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new LlmRequestError(signal.aborted ? LlmFailureReason.Timeout : LlmFailureReason.InvalidResponse);
  }
}

/** The answer text of the first candidate, without thought parts. A blocked prompt has no candidates. */
function extractReplyText(body: unknown): string {
  const reply = (body ?? {}) as { promptFeedback?: { blockReason?: unknown }; candidates?: unknown };
  if (reply.promptFeedback?.blockReason !== undefined) {
    throw new LlmRequestError(LlmFailureReason.Blocked);
  }
  const candidates = Array.isArray(reply.candidates) ? (reply.candidates as unknown[]) : [];
  const parts = ((candidates[0] ?? {}) as { content?: { parts?: unknown } }).content?.parts;
  const text = Array.isArray(parts) ? (parts as unknown[]).map(readPartText).join('') : '';
  if (text === '') {
    throw new LlmRequestError(LlmFailureReason.InvalidResponse);
  }
  return text;
}

function readPartText(part: unknown): string {
  const { text, thought } = (part ?? {}) as { text?: unknown; thought?: unknown };
  return typeof text === 'string' && thought !== true ? text : '';
}

function parseReplyJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new LlmRequestError(LlmFailureReason.InvalidResponse);
  }
}
