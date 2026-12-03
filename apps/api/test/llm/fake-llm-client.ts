import type { LlmClient, LlmJsonRequest } from '../../src/bll/interfaces/llm-client.js';

/** An LlmClient that records each request and answers with a fixed reply, or fails. */
export class FakeLlmClient implements LlmClient {
  readonly requests: LlmJsonRequest[] = [];

  constructor(private readonly answer: (request: LlmJsonRequest) => unknown) {}

  async completeJson(request: LlmJsonRequest): Promise<unknown> {
    this.requests.push(request);
    return this.answer(request);
  }
}

/** A client that never answers and ignores the abort signal, like a hung connection. */
export class HangingLlmClient implements LlmClient {
  completeJson(): Promise<unknown> {
    return new Promise(() => undefined);
  }
}

/** A logger that keeps every line, so tests can prove what is and is not logged. */
export class RecordingLogger {
  readonly lines: string[] = [];

  log(message: unknown): void {
    this.lines.push(String(message));
  }

  warn(message: unknown): void {
    this.lines.push(String(message));
  }
}

/** The merchant names a request carries, read back from its user prompt. */
export function readSentMerchants(request: LlmJsonRequest): { id: number; name: string }[] {
  const json = request.userPrompt.slice(request.userPrompt.indexOf('['));
  return JSON.parse(json) as { id: number; name: string }[];
}
