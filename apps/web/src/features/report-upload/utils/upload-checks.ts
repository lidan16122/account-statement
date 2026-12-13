import { ErrorCode, findFormatByFileName, MAX_UPLOAD_BYTES } from '@statement/core/contracts';

const CONTENT_DISPOSITION_FILE_NAME = /filename="(?<fileName>[^"]+)"/;

/**
 * The error the API would return for this file, checked before uploading so the user gets
 * the answer at once. The API checks again; this is a convenience, not a guard.
 */
export function findUploadProblem(file: Pick<File, 'name' | 'size'>): ErrorCode | undefined {
  if (findFormatByFileName(file.name) === undefined) {
    return ErrorCode.UnsupportedFile;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return ErrorCode.FileTooLarge;
  }
  return undefined;
}

/** The file name in `attachment; filename="..."`, or undefined when the header has none. */
export function readAttachmentFileName(contentDisposition: string | undefined): string | undefined {
  return CONTENT_DISPOSITION_FILE_NAME.exec(contentDisposition ?? '')?.groups?.['fileName'];
}
