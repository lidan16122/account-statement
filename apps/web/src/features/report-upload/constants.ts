import { MAX_UPLOAD_BYTES, STATEMENT_FILE_TYPES } from '@statement/core/contracts';

const BYTES_PER_MEGABYTE = 1024 * 1024;

/** The upload limit in whole megabytes, for messages. */
export const MAX_UPLOAD_MEGABYTES = MAX_UPLOAD_BYTES / BYTES_PER_MEGABYTE;

/** The file picker's `accept`: each accepted format's extension and MIME type, since browsers differ. */
export const STATEMENT_FILE_ACCEPT = Object.values(STATEMENT_FILE_TYPES)
  .flatMap((fileType) => [fileType.extension, fileType.mimeType])
  .join(',');

/** Used when the API response has no file name in Content-Disposition. */
export const FALLBACK_REPORT_FILE_NAME = 'statement.html';

export const HTML_MIME_TYPE = 'text/html;charset=utf-8';
