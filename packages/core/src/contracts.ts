/**
 * The browser-safe slice of core: error codes, accepted file types and upload limits shared by
 * the API and the web app. Kept apart from the main entry so the web bundle never pulls in
 * SheetJS or pdf.js.
 */
export { ErrorCode } from './enums/error-code.js';
export { StatementFormat } from './enums/statement-format.js';
export {
  MAX_UPLOAD_BYTES,
  REPORT_UPLOAD_FIELD,
  REPORTS_ENDPOINT_PATH,
  STATEMENT_FILE_TYPES,
  type StatementFileType,
} from './constants/upload-contract.js';
export { findFormatByFileName } from './files/statement-file-type.js';
