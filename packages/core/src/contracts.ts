/**
 * The browser-safe slice of core: error codes and upload limits shared by the API and the
 * web app. Kept apart from the main entry so the web bundle never pulls in SheetJS.
 */
export { ErrorCode } from './enums/error-code.js';
export {
  MAX_UPLOAD_BYTES,
  REPORT_UPLOAD_FIELD,
  REPORTS_ENDPOINT_PATH,
  XLSX_EXTENSION,
  XLSX_MIME_TYPE,
} from './constants/upload-contract.js';
