import { readPdfText, StatementError } from '@statement/core';
import { parentPort, workerData } from 'node:worker_threads';
import type { PdfTextWorkerInput, PdfTextWorkerReply } from './pdf-text-worker.messages.js';

/** Runs pdf.js on one upload inside a worker thread and posts the text runs, or why it could not, back. */
async function readUpload({ bytes }: PdfTextWorkerInput): Promise<PdfTextWorkerReply> {
  try {
    return { isRead: true, text: await readPdfText(bytes) };
  } catch (error) {
    return error instanceof StatementError ? { isRead: false, code: error.code, reason: error.message } : { isRead: false };
  }
}

parentPort?.postMessage(await readUpload(workerData as PdfTextWorkerInput));
