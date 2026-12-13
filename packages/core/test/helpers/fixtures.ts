import { readFileSync } from 'node:fs';
import { expect } from 'vitest';
import type { ErrorCode } from '../../src/enums/error-code.js';
import { StatementError } from '../../src/errors/statement-error.js';
import type { CellValue, SheetGrid } from '../../src/xlsx/read-sheet-grid.js';

export const SAMPLE_FIXTURE = 'isracard-sample.xlsx';
export const MISMATCH_FIXTURE = 'isracard-totals-mismatch.xlsx';
export const PDF_SAMPLE_FIXTURE = 'isracard-sample.pdf';
export const PDF_MISMATCH_FIXTURE = 'isracard-totals-mismatch.pdf';
export const PDF_PASSWORD_FIXTURE = 'password-protected.pdf';

export function readFixtureBytes(fileName: string): Uint8Array {
  return new Uint8Array(readFileSync(new URL(`../fixtures/${fileName}`, import.meta.url)));
}

export function toGrid(rows: CellValue[][]): SheetGrid {
  return { sheetName: 'פירוט עסקאות', rows };
}

export function indexOfRowContaining(rows: CellValue[][], text: string): number {
  const index = rows.findIndex((row) => row.some((cell) => typeof cell === 'string' && cell.includes(text)));
  if (index < 0) {
    throw new Error(`fixture has no row containing ${text}`);
  }
  return index;
}

export function expectStatementError(action: () => unknown, code: ErrorCode): void {
  let caught: unknown;
  try {
    action();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(StatementError);
  expect((caught as StatementError).code).toBe(code);
}

export async function expectStatementRejection(action: () => Promise<unknown>, code: ErrorCode): Promise<void> {
  const caught: unknown = await action().then(
    () => undefined,
    (error: unknown) => error,
  );
  expect(caught).toBeInstanceOf(StatementError);
  expect((caught as StatementError).code).toBe(code);
}
