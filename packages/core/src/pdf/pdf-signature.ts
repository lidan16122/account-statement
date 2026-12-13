/** Every PDF starts with "%PDF-" (followed by the version, such as "1.7"). */
const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d] as const;

/**
 * True when the bytes start with the PDF header. Readers tolerate junk before the header, but
 * a bank's statement starts with it, and the extension alone proves nothing.
 */
export function hasPdfSignature(bytes: Uint8Array): boolean {
  return bytes.byteLength >= PDF_SIGNATURE.length && PDF_SIGNATURE.every((byte, index) => bytes[index] === byte);
}
