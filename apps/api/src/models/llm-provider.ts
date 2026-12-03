/** LLM providers the categorization layer can call. A new one is a new LlmClient plus a case in the factory. */
export const LlmProvider = {
  Gemini: 'gemini',
} as const;

export type LlmProvider = (typeof LlmProvider)[keyof typeof LlmProvider];
