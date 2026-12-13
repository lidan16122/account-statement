import { ErrorCode, StatementError } from '@statement/core';
import { describe, expect, it } from 'vitest';
import { BROKEN_PDF_BYTES, buildBlankPdf } from '../../../../packages/core/test/helpers/blank-pdf.js';
import { PDF_PASSWORD_FIXTURE, PDF_SAMPLE_FIXTURE, readFixtureBytes } from '../../../../packages/core/test/helpers/fixtures.js';
import { IsolatedPdfTextReader, type PdfWorkerLimits } from '../../src/bll/external/isolated-pdf-text-reader.js';

/** Generous enough for the worker to load core from TypeScript source through tsx. */
const TEST_LIMITS: PdfWorkerLimits = { timeoutMs: 30_000, maxOldGenerationSizeMb: 256, maxYoungGenerationSizeMb: 32 };
const WORKER_TEST_TIMEOUT_MS = 60_000;

async function readErrorCode(read: () => Promise<unknown>): Promise<ErrorCode | undefined> {
  try {
    await read();
    return undefined;
  } catch (error) {
    expect(error).toBeInstanceOf(StatementError);
    return (error as StatementError).code;
  }
}

describe('IsolatedPdfTextReader', () => {
  const reader = new IsolatedPdfTextReader(TEST_LIMITS);

  it(
    'reads the notice’s text in a worker thread',
    async () => {
      const text = await reader.read(readFixtureBytes(PDF_SAMPLE_FIXTURE));
      expect(text.pages).toHaveLength(3);
      expect(text.pages[0]?.runs.map((run) => run.text)).toContain('ישראכרט');
    },
    WORKER_TEST_TIMEOUT_MS,
  );

  it.each([
    ['a broken PDF', BROKEN_PDF_BYTES, ErrorCode.UnsupportedFile],
    ['a password-protected PDF', readFixtureBytes(PDF_PASSWORD_FIXTURE), ErrorCode.UnsupportedFile],
    ['a PDF without a text layer', buildBlankPdf(1), ErrorCode.UnknownFormat],
  ])(
    'passes core’s error code back for %s',
    async (_case, bytes, code) => {
      expect(await readErrorCode(() => reader.read(bytes))).toBe(code);
    },
    WORKER_TEST_TIMEOUT_MS,
  );

  it('stops a worker that runs past its deadline and refuses the file', async () => {
    const hurried = new IsolatedPdfTextReader({ ...TEST_LIMITS, timeoutMs: 1 });
    expect(await readErrorCode(() => hurried.read(readFixtureBytes(PDF_SAMPLE_FIXTURE)))).toBe(ErrorCode.UnsupportedFile);
  });
});
