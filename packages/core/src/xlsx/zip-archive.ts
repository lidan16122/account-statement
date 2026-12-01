/** First four bytes of every zip archive, xlsx included ("PK\x03\x04"). */
const LOCAL_FILE_HEADER_SIGNATURE = 0x04034b50;
const END_OF_CENTRAL_DIRECTORY_SIGNATURE = 0x06054b50;
const CENTRAL_DIRECTORY_HEADER_SIGNATURE = 0x02014b50;

const END_OF_CENTRAL_DIRECTORY_SIZE = 22;
const MAX_ARCHIVE_COMMENT_LENGTH = 0xffff;
const EOCD_ENTRY_COUNT_OFFSET = 10;
const EOCD_DIRECTORY_OFFSET_OFFSET = 16;

const CENTRAL_HEADER_SIZE = 46;
const CENTRAL_UNCOMPRESSED_SIZE_OFFSET = 24;
const CENTRAL_FILE_NAME_LENGTH_OFFSET = 28;
const CENTRAL_EXTRA_LENGTH_OFFSET = 30;
const CENTRAL_COMMENT_LENGTH_OFFSET = 32;

/** Zip64 marks sizes it cannot fit in 32 bits with this value; treated as "too large". */
const ZIP64_SIZE_MARKER = 0xffffffff;

/** True when the bytes start with the zip local-file-header signature. */
export function hasZipSignature(bytes: Uint8Array): boolean {
  return bytes.byteLength >= Uint32Array.BYTES_PER_ELEMENT && toView(bytes).getUint32(0, true) === LOCAL_FILE_HEADER_SIGNATURE;
}

/**
 * Sum the uncompressed sizes the archive's central directory declares, so a zip bomb can be
 * refused before anything is inflated. Returns undefined when the directory is missing or broken.
 */
export function sumDeclaredUncompressedBytes(bytes: Uint8Array): number | undefined {
  const view = toView(bytes);
  const eocdOffset = findEndOfCentralDirectory(view);
  if (eocdOffset === undefined) {
    return undefined;
  }
  const entryCount = view.getUint16(eocdOffset + EOCD_ENTRY_COUNT_OFFSET, true);
  let offset = view.getUint32(eocdOffset + EOCD_DIRECTORY_OFFSET_OFFSET, true);
  let total = 0;
  for (let entry = 0; entry < entryCount; entry += 1) {
    if (offset + CENTRAL_HEADER_SIZE > view.byteLength || view.getUint32(offset, true) !== CENTRAL_DIRECTORY_HEADER_SIGNATURE) {
      return undefined;
    }
    const size = view.getUint32(offset + CENTRAL_UNCOMPRESSED_SIZE_OFFSET, true);
    total += size === ZIP64_SIZE_MARKER ? Number.POSITIVE_INFINITY : size;
    offset += centralHeaderLength(view, offset);
  }
  return total;
}

function findEndOfCentralDirectory(view: DataView): number | undefined {
  const lastStart = view.byteLength - END_OF_CENTRAL_DIRECTORY_SIZE;
  const firstStart = Math.max(0, lastStart - MAX_ARCHIVE_COMMENT_LENGTH);
  for (let offset = lastStart; offset >= firstStart; offset -= 1) {
    if (view.getUint32(offset, true) === END_OF_CENTRAL_DIRECTORY_SIGNATURE) {
      return offset;
    }
  }
  return undefined;
}

function centralHeaderLength(view: DataView, offset: number): number {
  const nameLength = view.getUint16(offset + CENTRAL_FILE_NAME_LENGTH_OFFSET, true);
  const extraLength = view.getUint16(offset + CENTRAL_EXTRA_LENGTH_OFFSET, true);
  const commentLength = view.getUint16(offset + CENTRAL_COMMENT_LENGTH_OFFSET, true);
  return CENTRAL_HEADER_SIZE + nameLength + extraLength + commentLength;
}

function toView(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}
