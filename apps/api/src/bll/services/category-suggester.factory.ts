import type { CategorySuggester } from '@statement/core';
import type { LlmConfig } from '../../config/llm.config.js';
import { LlmProvider } from '../../models/llm-provider.js';
import { GeminiClient } from '../external/gemini.client.js';
import type { LlmClient } from '../interfaces/llm-client.js';
import { LlmCategorySuggester } from './llm-category-suggester.service.js';

/** One client constructor per provider; the Record type makes a new provider fail to compile until it has one. */
const LLM_CLIENT_FACTORIES: Readonly<Record<LlmProvider, (config: LlmConfig) => LlmClient>> = {
  [LlmProvider.Gemini]: (config) => new GeminiClient({ apiKey: config.apiKey, model: config.model }),
};

/** The suggester for the configured LLM provider. */
export function createCategorySuggester(config: LlmConfig): CategorySuggester {
  return new LlmCategorySuggester(LLM_CLIENT_FACTORIES[config.provider](config), config.timeoutMs);
}
