import { Injectable, type PipeTransform } from '@nestjs/common';
import { ErrorCode, hasZipSignature, MAX_UPLOAD_BYTES, StatementError, UnsupportedFileError, XLSX_EXTENSION } from '@statement/core';
import { basename } from 'node:path';
import type { UploadedXlsx } from '../../models/uploaded-xlsx.js';

const MAX_FILE_NAME_LENGTH = 255;
/** Busboy decodes multipart file names as latin1; browsers send UTF-8. */
const MULTIPART_NAME_ENCODING = 'latin1';

/**
 * Accepts only a real xlsx: a file is present, its name ends in .xlsx, it fits the size
 * limit, and its bytes start with the zip signature (the extension alone proves nothing).
 */
@Injectable()
export class XlsxUploadPipe implements PipeTransform<Express.Multer.File | undefined, UploadedXlsx> {
  transform(file: Express.Multer.File | undefined): UploadedXlsx {
    if (!file) {
      throw new UnsupportedFileError('no file was uploaded');
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new StatementError(ErrorCode.FileTooLarge, 'file is larger than the upload limit');
    }
    const originalName = toSafeFileName(file.originalname);
    if (!originalName.toLowerCase().endsWith(XLSX_EXTENSION)) {
      throw new UnsupportedFileError('file name does not end in .xlsx');
    }
    const bytes = new Uint8Array(file.buffer.buffer, file.buffer.byteOffset, file.buffer.byteLength);
    if (!hasZipSignature(bytes)) {
      throw new UnsupportedFileError('file content is not a zip archive');
    }
    return { bytes, originalName };
  }
}

function toSafeFileName(rawName: string): string {
  const decoded = Buffer.from(rawName, MULTIPART_NAME_ENCODING).toString('utf8');
  return basename(decoded.replaceAll('\\', '/')).slice(-MAX_FILE_NAME_LENGTH);
}
