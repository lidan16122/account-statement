import { Injectable, type PipeTransform } from '@nestjs/common';
import { ErrorCode, findFormatByFileName, hasSignatureOf, MAX_UPLOAD_BYTES, StatementError, UnsupportedFileError } from '@statement/core';
import { basename } from 'node:path';
import type { UploadedStatement } from '../../models/uploaded-statement.js';

const MAX_FILE_NAME_LENGTH = 255;
/** Busboy decodes multipart file names as latin1; browsers send UTF-8. */
const MULTIPART_NAME_ENCODING = 'latin1';

/**
 * Accepts only a real statement file: a file is present, it fits the size limit, its name ends
 * in .xlsx or .pdf, and its bytes start with that format's signature (the extension alone
 * proves nothing).
 */
@Injectable()
export class StatementUploadPipe implements PipeTransform<Express.Multer.File | undefined, UploadedStatement> {
  transform(file: Express.Multer.File | undefined): UploadedStatement {
    if (!file) {
      throw new UnsupportedFileError('no file was uploaded');
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new StatementError(ErrorCode.FileTooLarge, 'file is larger than the upload limit');
    }
    const originalName = toSafeFileName(file.originalname);
    const format = findFormatByFileName(originalName);
    if (format === undefined) {
      throw new UnsupportedFileError('file name does not end in .xlsx or .pdf');
    }
    const bytes = new Uint8Array(file.buffer.buffer, file.buffer.byteOffset, file.buffer.byteLength);
    if (!hasSignatureOf(format, bytes)) {
      throw new UnsupportedFileError('file content does not match its extension');
    }
    return { bytes, originalName };
  }
}

function toSafeFileName(rawName: string): string {
  const decoded = Buffer.from(rawName, MULTIPART_NAME_ENCODING).toString('utf8');
  return basename(decoded.replaceAll('\\', '/')).slice(-MAX_FILE_NAME_LENGTH);
}
