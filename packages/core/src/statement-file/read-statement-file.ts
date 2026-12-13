import { StatementFormat } from '../enums/statement-format.js';
import { UnsupportedFileError } from '../errors/statement-error.js';
import { findFormatBySignature } from '../files/statement-file-type.js';
import { parseIsracardPdfStatement } from '../parsing/isracard-pdf/isracard-pdf-parser.js';
import { parseIsracardStatement } from '../parsing/isracard/isracard-parser.js';
import { readPdfText, type PdfText } from '../pdf/read-pdf-text.js';
import type { ParsedStatement } from '../types/statement.types.js';
import { readSheetGrid } from '../xlsx/read-sheet-grid.js';

/** Reads a PDF's text runs. The default runs pdf.js in this thread; the API passes one that isolates it in a worker. */
export type PdfTextSource = (bytes: Uint8Array) => Promise<PdfText>;

type StatementReader = (bytes: Uint8Array, readPdf: PdfTextSource) => Promise<ParsedStatement>;

/** Reads one format's bytes into a statement; a new format is a new entry here. */
const STATEMENT_READERS: Readonly<Record<StatementFormat, StatementReader>> = {
  [StatementFormat.Xlsx]: (bytes) => Promise.resolve(parseIsracardStatement(readSheetGrid(bytes))),
  [StatementFormat.Pdf]: async (bytes, readPdf) => parseIsracardPdfStatement(await readPdf(bytes)),
};

/**
 * Parse a statement file of either format, chosen by its signature rather than its name.
 * Totals are checked later, by verifyTotals. Throws UnsupportedFileError for any other file.
 */
export async function readStatementFile(bytes: Uint8Array, readPdf: PdfTextSource = readPdfText): Promise<ParsedStatement> {
  const format = findFormatBySignature(bytes);
  if (format === undefined) {
    throw new UnsupportedFileError('file is neither an xlsx workbook nor a pdf');
  }
  return await STATEMENT_READERS[format](bytes, readPdf);
}
