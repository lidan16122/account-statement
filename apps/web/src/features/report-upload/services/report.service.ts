import { REPORT_UPLOAD_FIELD, REPORTS_ENDPOINT_PATH } from '@statement/core/contracts';
import { apiClient } from '../../../services/api.client.ts';
import type { HttpClient } from '../../../services/http.client.ts';
import { FALLBACK_REPORT_FILE_NAME } from '../constants.ts';
import type { GeneratedReport } from '../types/report.types.ts';
import { readAttachmentFileName } from '../utils/upload-checks.ts';

const CONTENT_DISPOSITION_HEADER = 'content-disposition';

/** Server calls of the report-upload feature. */
export interface ReportService {
  /** Upload one export and get the rendered report. Rejects with ApiError. */
  createReport(file: File, signal?: AbortSignal): Promise<GeneratedReport>;
}

/** Build the report service over any HttpClient, so tests can pass a fake. */
export function createReportService(http: HttpClient): ReportService {
  return {
    async createReport(file, signal) {
      const form = new FormData();
      form.append(REPORT_UPLOAD_FIELD, file, file.name);
      const response = await http.postForm(REPORTS_ENDPOINT_PATH, form, signal);
      return {
        html: response.body,
        fileName: readAttachmentFileName(response.headers[CONTENT_DISPOSITION_HEADER]) ?? FALLBACK_REPORT_FILE_NAME,
      };
    },
  };
}

/** The report service the app uses. */
export const reportService: ReportService = createReportService(apiClient);
