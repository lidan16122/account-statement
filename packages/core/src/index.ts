/** Public API of @statement/core: framework-free statement parsing, categorization and report model. */
export { ErrorCode } from './enums/error-code.js';
export { CategoryId, CategorySource } from './enums/category-id.js';
export { TransactionFlag } from './enums/transaction-flag.js';
export { Currency, Issuer, type KnownCurrency } from './enums/currency.js';
export {
  MAX_UPLOAD_BYTES,
  REPORT_UPLOAD_FIELD,
  REPORTS_ENDPOINT_PATH,
  XLSX_EXTENSION,
  XLSX_MIME_TYPE,
} from './constants/upload-contract.js';

export { StatementError, TotalsMismatchError, UnknownFormatError, UnsupportedFileError } from './errors/statement-error.js';

export { MINOR_UNITS_PER_MAJOR, parseAmountText, sumMinorUnits, toMinorUnits } from './money/minor-units.js';
export { parseCurrencyText, toCurrencyCode, type CurrencyAmount } from './money/currency-text.js';
export { cleanText, collapseWhitespace, normalizeQuotes, stripBidiControls, toComparableText } from './text/normalize-text.js';

export { readSheetGrid, type CellValue, type SheetGrid } from './xlsx/read-sheet-grid.js';
export { hasZipSignature, sumDeclaredUncompressedBytes } from './xlsx/zip-archive.js';
export { parseIsracardStatement } from './parsing/isracard/isracard-parser.js';

export { CATEGORY_CATALOG, FALLBACK_CATEGORY_ID, isCategoryId, type CategoryDefinition } from './categorize/category-catalog.js';
export { Categorizer, createSeedCategorizer, type CategoryAssignment } from './categorize/categorizer.js';
export {
  EmptyCategoryOverrides,
  MapCategoryOverrides,
  parseCategoryOverrides,
  type CategoryOverrides,
} from './categorize/category-overrides.js';
export { KeywordMatcher, parseKeywordRuleSet, type KeywordRuleSet } from './categorize/keyword-rules.js';
export { normalizeForMatching, toMerchantKey } from './categorize/merchant-key.js';

export { verifyTotals } from './report-model/totals-check.js';
export { buildReportModel, calculateShare } from './report-model/build-report-model.js';
export { createReportModelFromXlsx } from './report-model/create-report-model.js';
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
