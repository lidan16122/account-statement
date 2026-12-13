/**
 * A valid PDF of blank pages, written by hand: it has no text layer, like a scan without OCR.
 * Every byte is ASCII, so string offsets are byte offsets for the cross-reference table.
 */
export function buildBlankPdf(pageCount: number): Uint8Array {
  const pageIds = Array.from({ length: pageCount }, (_, index) => index + 3);
  const objects = [
    '<</Type/Catalog/Pages 2 0 R>>',
    `<</Type/Pages/Kids[${pageIds.map((id) => `${id} 0 R`).join(' ')}]/Count ${pageCount}>>`,
    ...pageIds.map(() => '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>'),
  ];
  let body = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(body.length);
    body += `${index + 1} 0 obj${object}endobj\n`;
  });
  const xrefOffset = body.length;
  const entries = offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${entries}`;
  body += `trailer<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return new TextEncoder().encode(body);
}

/** Bytes that start like a PDF and are not one. */
export const BROKEN_PDF_BYTES = new TextEncoder().encode('%PDF-1.7\nthis is not a pdf body\n');
