import type { ReportService } from '../features/report-upload/services/report.service.ts';
import type { GeneratedReport } from '../features/report-upload/types/report.types.ts';
import type { HttpClient, HttpTextResponse } from '../services/http.client.ts';

export const SAMPLE_REPORT: GeneratedReport = {
  html: '<!doctype html><html lang="he" dir="rtl"><body><main class="page"><h1>פירוט עסקאות, נובמבר 2026</h1></main></body></html>',
  fileName: 'statement-2026-11.html',
};

/** A ReportService that resolves with a report or rejects with a given error, and records calls. */
export class FakeReportService implements ReportService {
  readonly uploadedFiles: File[] = [];

  constructor(private readonly outcome: { report: GeneratedReport } | { error: unknown } = { report: SAMPLE_REPORT }) {}

  async createReport(file: File): Promise<GeneratedReport> {
    this.uploadedFiles.push(file);
    if ('error' in this.outcome) {
      throw this.outcome.error;
    }
    return this.outcome.report;
  }
}

/** An HttpClient that returns a fixed response and records the last request. */
export class FakeHttpClient implements HttpClient {
  lastPath: string | undefined;
  lastForm: FormData | undefined;

  constructor(private readonly response: HttpTextResponse) {}

  async postForm(path: string, form: FormData): Promise<HttpTextResponse> {
    this.lastPath = path;
    this.lastForm = form;
    return this.response;
  }
}

export function makeFile(name: string, sizeInBytes = 16): File {
  return new File([new Uint8Array(sizeInBytes)], name, { type: 'application/octet-stream' });
}
