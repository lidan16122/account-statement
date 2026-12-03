/** A JSON Schema object sent to the provider to constrain the reply. */
export type JsonSchema = Readonly<Record<string, unknown>>;

/** One request for a JSON answer. */
export interface LlmJsonRequest {
  readonly systemPrompt: string;
  readonly userPrompt: string;
  readonly responseSchema: JsonSchema;
}

/**
 * The narrow seam between the categorization layer and an LLM provider (Gemini today; Groq or
 * Ollama later). An implementation sends one request at temperature 0, honors the abort signal,
 * returns the parsed JSON reply, and throws LlmRequestError on any failure.
 */
export interface LlmClient {
  completeJson(request: LlmJsonRequest, signal: AbortSignal): Promise<unknown>;
}
