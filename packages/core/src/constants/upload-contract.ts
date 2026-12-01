/** Largest upload the API accepts and the web app lets the user pick: 5 MB. */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** The only file extension the app accepts. */
export const XLSX_EXTENSION = '.xlsx';

/** The MIME type browsers send for xlsx files; used for the file picker's `accept`. */
export const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** The multipart field of POST /api/reports that carries the statement file. */
export const REPORT_UPLOAD_FIELD = 'file';

/** Path of the report endpoint, relative to the API origin. */
export const REPORTS_ENDPOINT_PATH = '/api/reports';
