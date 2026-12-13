import { StatementError, UnsupportedFileError, type PdfText } from '@statement/core';
import { Worker } from 'node:worker_threads';
import type { PdfTextReader } from '../interfaces/pdf-text-reader.js';
import type { PdfTextWorkerInput, PdfTextWorkerReply } from './pdf-text-worker.messages.js';

/** How long and how much memory one PDF may take before the worker is stopped. */
export interface PdfWorkerLimits {
  readonly timeoutMs: number;
  readonly maxOldGenerationSizeMb: number;
  readonly maxYoungGenerationSizeMb: number;
}

/**
 * Tests import this file as TypeScript source. The worker then needs tsx to load TypeScript and
 * core's `source` export condition, exactly as Vitest resolves it; the built app runs the
 * compiled worker with no flags.
 */
const IS_TYPESCRIPT_SOURCE = import.meta.url.endsWith('.ts');
const WORKER_URL = new URL(IS_TYPESCRIPT_SOURCE ? './pdf-text.worker.ts' : './pdf-text.worker.js', import.meta.url);
const WORKER_EXEC_ARGV = IS_TYPESCRIPT_SOURCE ? ['--import', 'tsx', '--conditions=source'] : [];

/**
 * Reads PDF text in a fresh worker thread per upload, with a memory cap and a deadline, so a
 * hostile or broken PDF that makes pdf.js loop or balloon costs that worker and not the server.
 * The worker's console output is drained and dropped: pdf.js messages can quote the document.
 */
export class IsolatedPdfTextReader implements PdfTextReader {
  constructor(private readonly limits: PdfWorkerLimits) {}

  async read(bytes: Uint8Array): Promise<PdfText> {
    const reply = await this.runWorker({ bytes });
    if (!reply.isRead) {
      throw reply.code === undefined ? new UnsupportedFileError('pdf reader failed') : new StatementError(reply.code, reply.reason ?? reply.code);
    }
    return reply.text;
  }

  private async runWorker(input: PdfTextWorkerInput): Promise<PdfTextWorkerReply> {
    const worker = new Worker(WORKER_URL, {
      workerData: input,
      execArgv: WORKER_EXEC_ARGV,
      resourceLimits: { maxOldGenerationSizeMb: this.limits.maxOldGenerationSizeMb, maxYoungGenerationSizeMb: this.limits.maxYoungGenerationSizeMb },
      stdout: true,
      stderr: true,
    });
    worker.stdout.resume();
    worker.stderr.resume();
    try {
      return await waitForReply(worker, this.limits.timeoutMs);
    } finally {
      await worker.terminate();
    }
  }
}

/** The worker's reply; rejects with UnsupportedFileError when it crashes, runs out of memory, exits silently or takes too long. */
function waitForReply(worker: Worker, timeoutMs: number): Promise<PdfTextWorkerReply> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new UnsupportedFileError('pdf took too long to read'));
    }, timeoutMs);
    const fail = (reason: string) => {
      clearTimeout(timer);
      reject(new UnsupportedFileError(reason));
    };
    worker.once('message', (reply: PdfTextWorkerReply) => {
      clearTimeout(timer);
      resolve(reply);
    });
    worker.once('error', () => {
      fail('pdf reader crashed');
    });
    worker.once('exit', () => {
      fail('pdf reader stopped without an answer');
    });
  });
}
