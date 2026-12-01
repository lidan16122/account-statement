/** Public API of the report-upload feature; pages import from here only. */
export { FileDropzone } from './components/FileDropzone.tsx';
export { ReportResult } from './components/ReportResult.tsx';
export { UploadFeedback } from './components/UploadFeedback.tsx';
export { useReportUpload } from './hooks/useReportUpload.ts';
export { useSaveReport } from './hooks/useSaveReport.ts';
export { reportUploadText } from './i18n.he.ts';
export type { ReportService } from './services/report.service.ts';
export { UploadStatus, type GeneratedReport, type UploadState } from './types/report.types.ts';
