import { ErrorCode } from '../enums/error-code.js';

/**
 * A statement the app cannot turn into a report. Messages get logged, so they describe the
 * structural problem only and never include merchant names, holder names or amounts.
 */
export class StatementError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'StatementError';
    this.code = code;
  }
}

/** The bytes are not a readable xlsx workbook. */
export class UnsupportedFileError extends StatementError {
  constructor(message: string) {
    super(ErrorCode.UnsupportedFile, message);
    this.name = 'UnsupportedFileError';
  }
}

/** The workbook is readable but is not an export layout the parser recognizes. */
export class UnknownFormatError extends StatementError {
  constructor(message: string) {
    super(ErrorCode.UnknownFormat, message);
    this.name = 'UnknownFormatError';
  }
}

/** The charged rows do not add up to the file's own totals, so no report may be produced. */
export class TotalsMismatchError extends StatementError {
  constructor(message: string) {
    super(ErrorCode.TotalsMismatch, message);
    this.name = 'TotalsMismatchError';
  }
}

/** The categorizer's LLM could not answer (down, rate-limited, timed out), so no report may be produced. */
export class CategorizationUnavailableError extends StatementError {
  constructor(message: string) {
    super(ErrorCode.CategorizationUnavailable, message);
    this.name = 'CategorizationUnavailableError';
  }
}
