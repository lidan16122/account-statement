import type { ErrorCode, PdfText } from '@statement/core';

/** What the PDF worker receives as its workerData. */
export interface PdfTextWorkerInput {
  readonly bytes: Uint8Array;
}

/**
 * The worker's one message back. A failure carries only core's error code and structural
 * message, never pdf.js's own text, which could quote the document.
 */
export type PdfTextWorkerReply =
  | { readonly isRead: true; readonly text: PdfText }
  | { readonly isRead: false; readonly code?: ErrorCode; readonly reason?: string };
