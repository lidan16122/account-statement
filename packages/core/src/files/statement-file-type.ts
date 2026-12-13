import { STATEMENT_FILE_TYPES } from '../constants/upload-contract.js';
import { StatementFormat } from '../enums/statement-format.js';
import { hasPdfSignature } from '../pdf/pdf-signature.js';
import { hasZipSignature } from '../xlsx/zip-archive.js';

const SIGNATURE_CHECKS: Readonly<Record<StatementFormat, (bytes: Uint8Array) => boolean>> = {
  [StatementFormat.Xlsx]: hasZipSignature,
  [StatementFormat.Pdf]: hasPdfSignature,
};

const FORMATS = Object.values(StatementFormat);

/** The format a file name claims by its extension, case-insensitive; undefined for any other file. */
export function findFormatByFileName(fileName: string): StatementFormat | undefined {
  const lowerCaseName = fileName.toLowerCase();
  return FORMATS.find((format) => lowerCaseName.endsWith(STATEMENT_FILE_TYPES[format].extension));
}

/** The format the bytes' signature shows (zip for xlsx, %PDF- for pdf); undefined for anything else. */
export function findFormatBySignature(bytes: Uint8Array): StatementFormat | undefined {
  return FORMATS.find((format) => SIGNATURE_CHECKS[format](bytes));
}

/** True when the bytes carry the signature of the given format. */
export function hasSignatureOf(format: StatementFormat, bytes: Uint8Array): boolean {
  return SIGNATURE_CHECKS[format](bytes);
}
