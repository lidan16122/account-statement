/** Public API of @statement/core: framework-free statement parsing, categorization and report model. */
export { ErrorCode } from './enums/error-code.js';
export { CategoryId, CategorySource } from './enums/category-id.js';
export { TransactionFlag } from './enums/transaction-flag.js';
export { Currency, Issuer, type KnownCurrency } from './enums/currency.js';
export { StatementFormat } from './enums/statement-format.js';
export {
  MAX_UPLOAD_BYTES,
  REPORT_UPLOAD_FIELD,
  REPORTS_ENDPOINT_PATH,
  STATEMENT_FILE_TYPES,
  type StatementFileType,
} from './constants/upload-contract.js';
export { findFormatByFileName, findFormatBySignature, hasSignatureOf } from './files/statement-file-type.js';

export {
  CategorizationUnavailableError,
  StatementError,
  TotalsMismatchError,
  UnknownFormatError,
  UnsupportedFileError,
} from './errors/statement-error.js';

export { MINOR_UNITS_PER_MAJOR, parseAmountText, sumMinorUnits, toMinorUnits } from './money/minor-units.js';
export { parseCurrencyText, toCurrencyCode, type CurrencyAmount } from './money/currency-text.js';
export { cleanText, collapseWhitespace, normalizeQuotes, stripBidiControls, toComparableText } from './text/normalize-text.js';

export { readSheetGrid, type CellValue, type SheetGrid } from './xlsx/read-sheet-grid.js';
export { hasZipSignature, sumDeclaredUncompressedBytes } from './xlsx/zip-archive.js';
export { parseIsracardStatement } from './parsing/isracard/isracard-parser.js';
export { hasPdfSignature } from './pdf/pdf-signature.js';
export { MAX_PDF_PAGES, readPdfText, type PdfText, type PdfTextPage, type PdfTextRun } from './pdf/read-pdf-text.js';
export { parseIsracardPdfStatement } from './parsing/isracard-pdf/isracard-pdf-parser.js';
export { readStatementFile, type PdfTextSource } from './statement-file/read-statement-file.js';

export { CATEGORY_CATALOG, FALLBACK_CATEGORY_ID, isCategoryId, type CategoryDefinition } from './categorize/category-catalog.js';
export { CategoryAssignments, type CategoryAssignment } from './categorize/category-assignments.js';
export { Categorizer } from './categorize/categorizer.js';
export { UNKNOWN_CATEGORY_SUGGESTION, type CategorySuggester, type CategorySuggestion } from './categorize/category-suggester.js';
export { normalizeForMatching, toMerchantKey } from './categorize/merchant-key.js';

export { verifyTotals } from './report-model/totals-check.js';
export { buildReportModel, calculateShare } from './report-model/build-report-model.js';
export { createReportModelFromFile } from './report-model/create-report-model.js';
export {
  REPORT_SCHEMA_VERSION,
  type ReportCategory,
  type ReportModel,
  type ReportPending,
  type ReportPendingTransaction,
  type ReportStatement,
  type ReportTotals,
  type ReportTransaction,
} from './types/report-model.types.js';

export type {
  ChargedTransaction,
  CurrencyCode,
  Installment,
  IsoDate,
  MinorUnits,
  ParsedStatement,
  PendingTransaction,
  StatementHeader,
  TransactionDetails,
  YearMonth,
} from './types/statement.types.js';
