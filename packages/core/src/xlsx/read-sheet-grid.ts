import { read, utils } from 'xlsx';
import { UnknownFormatError, UnsupportedFileError } from '../errors/statement-error.js';
import { hasZipSignature, sumDeclaredUncompressedBytes } from './zip-archive.js';

/** The value of one cell as the parser sees it. */
export type CellValue = string | number | null;

/** The first worksheet of a workbook as rows of raw cell values; the parser's only input. */
export interface SheetGrid {
  readonly sheetName: string;
  readonly rows: readonly (readonly CellValue[])[];
}

/** Largest total the archive may expand to; a real monthly export is well under 1 MB. */
const MAX_UNCOMPRESSED_BYTES = 50 * 1024 * 1024;

/**
 * Read the first worksheet of an xlsx file into a grid of raw values.
 * This module is the only place that knows SheetJS, so parsers stay testable with plain arrays.
 * The zip checks run first because SheetJS would otherwise read arbitrary text as a sheet.
 */
export function readSheetGrid(bytes: Uint8Array): SheetGrid {
  assertSafeXlsxArchive(bytes);
  const workbook = readWorkbook(bytes);
  const sheetName = workbook.SheetNames[0];
  const sheet = sheetName === undefined ? undefined : workbook.Sheets[sheetName];
  if (sheetName === undefined || sheet === undefined) {
    throw new UnknownFormatError('workbook has no worksheet');
  }
  const rawRows = utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: null, blankrows: true });
  return { sheetName, rows: rawRows.map((row) => row.map(toCellValue)) };
}

function assertSafeXlsxArchive(bytes: Uint8Array): void {
  if (!hasZipSignature(bytes)) {
    throw new UnsupportedFileError('file is not a zip archive');
  }
  const declaredBytes = sumDeclaredUncompressedBytes(bytes);
  if (declaredBytes === undefined) {
    throw new UnsupportedFileError('zip central directory is missing or broken');
  }
  if (declaredBytes > MAX_UNCOMPRESSED_BYTES) {
    throw new UnsupportedFileError('archive expands beyond the allowed size');
  }
}

function readWorkbook(bytes: Uint8Array): ReturnType<typeof read> {
  try {
    return read(bytes, { type: 'array', cellFormula: false, cellHTML: false, cellText: false, cellDates: false });
  } catch {
    throw new UnsupportedFileError('file is not a readable xlsx workbook');
  }
}

function toCellValue(value: unknown): CellValue {
  if (typeof value === 'string' || typeof value === 'number') {
    return value;
  }
  if (typeof value === 'boolean') {
    return String(value);
  }
  return null;
}
