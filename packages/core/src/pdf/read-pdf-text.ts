import type * as PdfJsModule from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { UnknownFormatError, UnsupportedFileError } from '../errors/statement-error.js';

/**
 * One run of text as the PDF draws it: usually a word or a number. Coordinates are in PDF
 * points, measured from the page's left edge (`x`) and from its top edge down to the baseline (`y`).
 */
export interface PdfTextRun {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  /** Font size in points; a near-zero height marks text drawn too small to see. */
  readonly height: number;
}

/** The text runs of one page, in the order the PDF draws them. */
export interface PdfTextPage {
  readonly runs: readonly PdfTextRun[];
}

/** Every page's text runs: the PDF parser's only input. Plain data, so it can cross a worker boundary. */
export interface PdfText {
  readonly pages: readonly PdfTextPage[];
}

/** A monthly statement runs a few pages; anything longer is not one and is refused before reading. */
export const MAX_PDF_PAGES = 20;

/** Index of the horizontal and vertical translation in a PDF text matrix. */
const MATRIX_X = 4;
const MATRIX_Y = 5;

type PdfJs = typeof PdfJsModule;

/**
 * pdf.js options for an untrusted upload: no script evaluation (the fix for CVE-2024-4367), no
 * font loading, no network or system access. Its log level is set to errors only where it is
 * loaded, since its warnings can quote document text.
 */
const SAFE_DOCUMENT_OPTIONS = {
  isEvalSupported: false,
  disableFontFace: true,
  useSystemFonts: false,
  useWorkerFetch: false,
  disableAutoFetch: true,
  disableStream: true,
  disableRange: true,
  enableXfa: false,
  isOffscreenCanvasSupported: false,
  isImageDecoderSupported: false,
} as const;

/**
 * Read the text runs of every page. This module is the only place that knows pdf.js, so the
 * parser stays testable with plain arrays. pdf.js is loaded on the first call rather than with
 * core, so a process that never reads a PDF (the API's main thread, an xlsx render) never loads
 * it. Throws UnsupportedFileError for a file pdf.js cannot open (broken, password-protected, too
 * many pages) and UnknownFormatError for a PDF with no text at all, such as a scan.
 */
export async function readPdfText(bytes: Uint8Array): Promise<PdfText> {
  const pdfjs: PdfJs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  // pdf.js takes ownership of the buffer it is given, so it reads a copy and the caller's bytes stay intact.
  const loadingTask = pdfjs.getDocument({ ...SAFE_DOCUMENT_OPTIONS, verbosity: pdfjs.VerbosityLevel.ERRORS, data: bytes.slice() });
  try {
    const document = await openDocument(loadingTask.promise, pdfjs);
    if (document.numPages > MAX_PDF_PAGES) {
      throw new UnsupportedFileError('pdf has more pages than a monthly statement');
    }
    const pages: PdfTextPage[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      pages.push(await readPage(await document.getPage(pageNumber)));
    }
    assertHasText(pages);
    return { pages };
  } finally {
    await loadingTask.destroy();
  }
}

async function openDocument(documentPromise: Promise<PDFDocumentProxy>, pdfjs: PdfJs): Promise<PDFDocumentProxy> {
  try {
    return await documentPromise;
  } catch (error) {
    if (error instanceof pdfjs.PasswordException) {
      throw new UnsupportedFileError('pdf is password protected');
    }
    throw new UnsupportedFileError('file is not a readable pdf');
  }
}

async function readPage(page: PDFPageProxy): Promise<PdfTextPage> {
  const pageHeight = page.getViewport({ scale: 1 }).height;
  const content = await page.getTextContent();
  const runs: PdfTextRun[] = [];
  for (const item of content.items) {
    if (!('str' in item) || item.str.trim() === '') {
      continue;
    }
    const matrix = item.transform as readonly number[];
    const x = matrix[MATRIX_X] ?? 0;
    const baseline = matrix[MATRIX_Y] ?? 0;
    runs.push({ text: item.str, x, y: pageHeight - baseline, width: item.width, height: item.height });
  }
  return { runs };
}

function assertHasText(pages: readonly PdfTextPage[]): void {
  if (pages.every((page) => page.runs.length === 0)) {
    throw new UnknownFormatError('pdf has no text layer');
  }
}
