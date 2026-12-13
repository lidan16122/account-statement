import { StatementFormat } from '../enums/statement-format.js';

/** Largest upload the API accepts and the web app lets the user pick: 5 MB. */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** How a statement format shows up as a file: its extension and the MIME type browsers send. */
export interface StatementFileType {
  readonly extension: string;
  readonly mimeType: string;
}

/** Every file type the app accepts, by format; the file picker's `accept` is built from it. */
export const STATEMENT_FILE_TYPES: Readonly<Record<StatementFormat, StatementFileType>> = {
  [StatementFormat.Xlsx]: {
    extension: '.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  },
  [StatementFormat.Pdf]: {
    extension: '.pdf',
    mimeType: 'application/pdf',
  },
};

/** The multipart field of POST /api/reports that carries the statement file. */
export const REPORT_UPLOAD_FIELD = 'file';

/** Path of the report endpoint, relative to the API origin. */
export const REPORTS_ENDPOINT_PATH = '/api/reports';
