import type { ApiErrorCode } from '../../../services/api.error.ts';

/** A rendered report ready to preview and download. */
export interface GeneratedReport {
  readonly html: string;
  readonly fileName: string;
}

/** The stages of one upload. */
export const UploadStatus = {
  Idle: 'idle',
  Uploading: 'uploading',
  Ready: 'ready',
  Failed: 'failed',
} as const;

/** Where the upload stands; each stage carries only what it can show. */
export type UploadState =
  | { readonly status: typeof UploadStatus.Idle }
  | { readonly status: typeof UploadStatus.Uploading; readonly fileName: string }
  | { readonly status: typeof UploadStatus.Ready; readonly fileName: string; readonly report: GeneratedReport }
  | { readonly status: typeof UploadStatus.Failed; readonly fileName: string; readonly errorCode: ApiErrorCode };
