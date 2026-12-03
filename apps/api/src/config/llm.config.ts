import { LlmProvider } from '../models/llm-provider.js';
import { readPositiveInteger, readText, type Environment } from './environment.js';

/** Settings of the LLM that categorizes every upload's merchants. */
export interface LlmConfig {
  readonly provider: LlmProvider;
  /** A secret: it comes from the environment (a secret manager in production) and is never logged. */
  readonly apiKey: string;
  readonly model: string;
  /** How long one attempt waits for the LLM before it counts as a timeout. */
  readonly timeoutMs: number;
}

const DEFAULT_PROVIDER = LlmProvider.Gemini;
/** Stable models on each provider's free tier. */
const DEFAULT_MODEL_BY_PROVIDER: Readonly<Record<LlmProvider, string>> = {
  [LlmProvider.Gemini]: 'gemini-3.5-flash-lite',
};
/** Gemini can take over 8 s for a month's merchants; with one retry the worst case stays under the web app's 60 s. */
const DEFAULT_TIMEOUT_MS = 15_000;
/** The model id becomes part of the request path, so only plain id characters are accepted. */
const MODEL_ID_PATTERN = /^[a-z0-9][a-z0-9.-]*$/i;
const PROVIDERS: ReadonlySet<string> = new Set(Object.values(LlmProvider));

/**
 * Read the LLM settings. Every report needs the LLM, so a missing API key, an unknown provider or a
 * malformed model id stops the app at startup instead of failing every upload later.
 */
export function loadLlmConfig(env: Environment): LlmConfig {
  const provider = readText(env, 'LLM_PROVIDER')?.toLowerCase() ?? DEFAULT_PROVIDER;
  if (!isLlmProvider(provider)) {
    throw new Error(`LLM_PROVIDER must be one of: ${[...PROVIDERS].join(', ')}`);
  }
  const apiKey = readText(env, 'LLM_API_KEY');
  if (apiKey === undefined) {
    throw new Error('LLM_API_KEY is required: every report is categorized by the LLM');
  }
  const model = readText(env, 'LLM_MODEL') ?? DEFAULT_MODEL_BY_PROVIDER[provider];
  if (!MODEL_ID_PATTERN.test(model)) {
    throw new Error('LLM_MODEL is not a valid model id');
  }
  return { provider, apiKey, model, timeoutMs: readPositiveInteger(env, 'LLM_TIMEOUT_MS', DEFAULT_TIMEOUT_MS) };
}

function isLlmProvider(value: string): value is LlmProvider {
  return PROVIDERS.has(value);
}
