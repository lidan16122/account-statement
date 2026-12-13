/**
 * Write the anonymized Isracard fixtures used by the tests:
 *   packages/core/test/fixtures/isracard-sample.xlsx               the xlsx export; totals add up
 *   packages/core/test/fixtures/isracard-totals-mismatch.xlsx      section total off by ₪1.00
 *   packages/core/test/fixtures/isracard-sample.pdf                the PDF charge notice; totals add up
 *   packages/core/test/fixtures/isracard-totals-mismatch.pdf       abroad total off by ₪1.00
 *   packages/core/test/fixtures/password-protected.pdf             one word behind a user password
 * Run with `pnpm fixture:generate`. The rows are fake; never put real statement data here.
 */
import PDFDocument from 'pdfkit';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { utils, write } from 'xlsx';
import { buildIsracardFixtureRows, type FixtureOptions } from '../packages/core/test/fixtures/isracard-fixture-rows.ts';
import { layoutIsracardPdfFixture, type FixtureRun, type PdfFixtureOptions } from '../packages/core/test/fixtures/isracard-pdf-fixture.ts';

const SHEET_NAME = 'פירוט עסקאות';
const FIXTURE_DIR = new URL('../packages/core/test/fixtures/', import.meta.url);
const FONT_DIR = new URL('../packages/report/assets/fonts/', import.meta.url);
/** Fixed document timestamp so regenerating does not change the committed bytes. */
const FIXED_CREATED_DATE = new Date(Date.UTC(2026, 10, 1));
const MISMATCH_DELTA_AGOROT = 100;
const PASSWORD_PROTECTED_FIXTURE = 'password-protected.pdf';
const FIXTURE_PASSWORD = 'fixture-only';

const XLSX_FIXTURES: readonly { readonly fileName: string; readonly options: FixtureOptions }[] = [
  { fileName: 'isracard-sample.xlsx', options: {} },
  { fileName: 'isracard-totals-mismatch.xlsx', options: { sectionTotalDelta: MISMATCH_DELTA_AGOROT } },
];

const PDF_FIXTURES: readonly { readonly fileName: string; readonly options: PdfFixtureOptions }[] = [
  { fileName: 'isracard-sample.pdf', options: {} },
  { fileName: 'isracard-totals-mismatch.pdf', options: { abroadTotalDelta: MISMATCH_DELTA_AGOROT } },
];

/**
 * The report's font comes split into a Hebrew and a Latin subset, so each run is drawn in
 * pieces: Hebrew letters and ₪ in the Hebrew subset, digits and punctuation in the Latin one.
 */
const HEBREW_SUBSET_CHARACTER = /[֐-׿₪]/u;
const FontFile = {
  hebrew: 'ibm-plex-sans-hebrew-hebrew-400-normal.woff2',
  hebrewBold: 'ibm-plex-sans-hebrew-hebrew-600-normal.woff2',
  latin: 'ibm-plex-sans-hebrew-latin-400-normal.woff2',
  latinBold: 'ibm-plex-sans-hebrew-latin-600-normal.woff2',
} as const;

type FontName = keyof typeof FontFile;

interface FontPiece {
  readonly text: string;
  readonly font: FontName;
}

function buildWorkbookBytes(options: FixtureOptions): Uint8Array {
  const sheet = utils.aoa_to_sheet(buildIsracardFixtureRows(options));
  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, sheet, SHEET_NAME);
  workbook.Workbook = { Views: [{ RTL: true }] };
  workbook.Props = { CreatedDate: FIXED_CREATED_DATE, ModifiedDate: FIXED_CREATED_DATE };
  return write(workbook, { type: 'buffer', bookType: 'xlsx', compression: true }) as Uint8Array;
}

/** Split a run into the pieces each font subset can draw, in reading order. */
function splitByFont(text: string, isBold: boolean): FontPiece[] {
  const pieces: FontPiece[] = [];
  for (const character of text) {
    const isHebrew = HEBREW_SUBSET_CHARACTER.test(character);
    const font: FontName = isHebrew ? (isBold ? 'hebrewBold' : 'hebrew') : isBold ? 'latinBold' : 'latin';
    const last = pieces.at(-1);
    if (last?.font === font) {
      pieces[pieces.length - 1] = { text: last.text + character, font };
    } else {
      pieces.push({ text: character, font });
    }
  }
  return pieces;
}

function createPdfDocument(options: PDFKit.PDFDocumentOptions = {}): PDFKit.PDFDocument {
  const document = new PDFDocument({ size: 'A4', margin: 0, info: { CreationDate: FIXED_CREATED_DATE }, ...options });
  for (const [name, file] of Object.entries(FontFile)) {
    document.registerFont(name, fileURLToPath(new URL(file, FONT_DIR)));
  }
  return document;
}

function measurePieces(document: PDFKit.PDFDocument, pieces: readonly FontPiece[], size: number): number {
  return pieces.reduce((width, piece) => width + document.font(piece.font).fontSize(size).widthOfString(piece.text), 0);
}

/**
 * Draw one run the way the notice does: a Hebrew run's pieces from right to left, a Latin or
 * numeric run as one piece. pdfkit lays each Hebrew piece out in visual order itself.
 */
function drawRun(document: PDFKit.PDFDocument, run: FixtureRun): void {
  const pieces = splitByFont(run.text, run.isBold);
  const isRightToLeft = pieces.some((piece) => piece.font.startsWith('hebrew'));
  let left = run.x;
  for (const piece of isRightToLeft ? [...pieces].reverse() : pieces) {
    document.font(piece.font).fontSize(run.size).text(piece.text, left, run.y, { lineBreak: false, baseline: 'alphabetic' });
    left += document.widthOfString(piece.text);
  }
}

/** Run the drawing, end the document and collect its bytes. */
async function renderPdf(document: PDFKit.PDFDocument, draw: () => void): Promise<Uint8Array> {
  const chunks: Buffer[] = [];
  document.on('data', (chunk: Buffer) => chunks.push(chunk));
  const finished = new Promise<void>((resolve) => {
    document.on('end', () => {
      resolve();
    });
  });
  draw();
  document.end();
  await finished;
  return new Uint8Array(Buffer.concat(chunks));
}

async function buildNoticePdfBytes(options: PdfFixtureOptions): Promise<Uint8Array> {
  const document = createPdfDocument();
  const measure = (text: string, size: number, isBold: boolean) => measurePieces(document, splitByFont(text, isBold), size);
  const runs = layoutIsracardPdfFixture(measure, options);
  const lastPage = Math.max(...runs.map((run) => run.page));
  return await renderPdf(document, () => {
    for (let page = 0; page <= lastPage; page += 1) {
      if (page > 0) {
        document.addPage();
      }
      for (const run of runs.filter((candidate) => candidate.page === page)) {
        drawRun(document, run);
      }
    }
  });
}

/** PDF 1.4 encryption (RC4) derives its key from the document id, so the bytes stay the same on every run. */
async function buildPasswordProtectedPdfBytes(): Promise<Uint8Array> {
  const document = createPdfDocument({ pdfVersion: '1.4', userPassword: FIXTURE_PASSWORD });
  return await renderPdf(document, () => {
    drawRun(document, { page: 0, text: 'פירוט', x: 400, y: 100, size: 12, width: 0, isBold: false });
  });
}

function writeFixture(fileName: string, bytes: Uint8Array): void {
  const target = new URL(fileName, FIXTURE_DIR);
  writeFileSync(target, bytes);
  console.log(`wrote ${fileURLToPath(target)}`);
}

for (const { fileName, options } of XLSX_FIXTURES) {
  writeFixture(fileName, buildWorkbookBytes(options));
}
for (const { fileName, options } of PDF_FIXTURES) {
  writeFixture(fileName, await buildNoticePdfBytes(options));
}
writeFixture(PASSWORD_PROTECTED_FIXTURE, await buildPasswordProtectedPdfBytes());
