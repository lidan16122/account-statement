import { describe, expect, it } from 'vitest';
import { createCategorySuggester } from '../../src/bll/services/category-suggester.factory.js';
import { LlmCategorySuggester } from '../../src/bll/services/llm-category-suggester.service.js';
import { loadAppConfig } from '../../src/config/app.config.js';
import { loadLlmConfig } from '../../src/config/llm.config.js';

describe('loadLlmConfig', () => {
  it('defaults to Gemini on a free-tier model with a fifteen-second timeout', () => {
    expect(loadLlmConfig({ LLM_API_KEY: ' key ' })).toEqual({
      provider: 'gemini',
      apiKey: 'key',
      model: 'gemini-3.5-flash-lite',
      timeoutMs: 15_000,
    });
    expect(loadLlmConfig({ LLM_PROVIDER: ' Gemini ', LLM_API_KEY: 'key' })).toMatchObject({ provider: 'gemini' });
  });

  it('takes the model and the timeout from the environment', () => {
    const env = { LLM_PROVIDER: 'gemini', LLM_API_KEY: 'key', LLM_MODEL: 'gemini-3.8-flash', LLM_TIMEOUT_MS: '3000' };
    expect(loadLlmConfig(env)).toMatchObject({ model: 'gemini-3.8-flash', timeoutMs: 3_000 });
    expect(loadAppConfig(env).llm).toMatchObject({ provider: 'gemini' });
  });

  it.each([
    ['no API key', {}, 'LLM_API_KEY is required: every report is categorized by the LLM'],
    ['a blank API key', { LLM_API_KEY: '  ' }, 'LLM_API_KEY is required: every report is categorized by the LLM'],
    ['an unknown provider', { LLM_PROVIDER: 'openai', LLM_API_KEY: 'key' }, 'LLM_PROVIDER must be one of: gemini'],
    ['a model id with a path in it', { LLM_API_KEY: 'key', LLM_MODEL: '../files' }, 'LLM_MODEL is not a valid model id'],
    ['a zero timeout', { LLM_API_KEY: 'key', LLM_TIMEOUT_MS: '0' }, 'LLM_TIMEOUT_MS must be a positive integer'],
    ['a timeout that is not a number', { LLM_API_KEY: 'key', LLM_TIMEOUT_MS: '5s' }, 'LLM_TIMEOUT_MS must be a positive integer'],
  ])('stops the app on %s', (_case, env, message) => {
    expect(() => loadLlmConfig(env)).toThrow(message);
    expect(() => loadAppConfig(env)).toThrow(message);
  });
});

describe('createCategorySuggester', () => {
  it('builds the LLM suggester for the configured provider', () => {
    expect(createCategorySuggester({ provider: 'gemini', apiKey: 'key', model: 'gemini-3.5-flash-lite', timeoutMs: 15_000 })).toBeInstanceOf(
      LlmCategorySuggester,
    );
  });
});
