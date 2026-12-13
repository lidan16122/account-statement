import type { PdfText } from '@statement/core';

/**
 * Reads the text runs of an uploaded PDF. Throws core's UnsupportedFileError for a file it cannot
 * read and UnknownFormatError for a PDF with no text, like core's readPdfText.
 */
export interface PdfTextReader {
  read(bytes: Uint8Array): Promise<PdfText>;
}
