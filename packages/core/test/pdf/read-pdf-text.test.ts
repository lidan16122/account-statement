import { describe, expect, it } from 'vitest';
import { ErrorCode } from '../../src/enums/error-code.js';
import { MAX_PDF_PAGES, readPdfText } from '../../src/pdf/read-pdf-text.js';
import { BROKEN_PDF_BYTES, buildBlankPdf } from '../helpers/blank-pdf.js';
import { expectStatementRejection, PDF_PASSWORD_FIXTURE, PDF_SAMPLE_FIXTURE, readFixtureBytes } from '../helpers/fixtures.js';

const text = await readPdfText(readFixtureBytes(PDF_SAMPLE_FIXTURE));
const firstPageTexts = text.pages[0]?.runs.map((run) => run.text) ?? [];

describe('readPdfText', () => {
  it('reads every page of the notice as text runs', () => {
    expect(text.pages).toHaveLength(3);
    expect(text.pages.every((page) => page.runs.length > 0)).toBe(true);
  });

  it('returns Hebrew words in reading order, not in the order their glyphs are drawn', () => {
    expect(firstPageTexts).toEqual(expect.arrayContaining(['פירוט', 'החיובים', 'ישראכרט', 'רכישות']));
  });

  it('measures runs from the page top to the baseline, in points', () => {
    const title = text.pages[0]?.runs.find((run) => run.text === 'רכישות');
    expect(title?.y).toBeCloseTo(230, 1);
    expect(title?.height).toBe(10);
    expect(title?.width).toBeGreaterThan(0);
  });

  it('keeps the hidden 1pt layer for the parser to drop', () => {
    expect(text.pages[1]?.runs.some((run) => run.height < 3)).toBe(true);
  });

  it('leaves the caller’s bytes intact', async () => {
    const bytes = readFixtureBytes(PDF_SAMPLE_FIXTURE);
    const before = bytes.slice();
    await readPdfText(bytes);
    expect(bytes).toEqual(before);
  });

  it('rejects bytes that only start like a PDF', async () => {
    await expectStatementRejection(() => readPdfText(BROKEN_PDF_BYTES), ErrorCode.UnsupportedFile);
  });

  it('rejects a password-protected PDF', async () => {
    await expectStatementRejection(() => readPdfText(readFixtureBytes(PDF_PASSWORD_FIXTURE)), ErrorCode.UnsupportedFile);
  });

  it('rejects a PDF with more pages than a statement before reading them', async () => {
    await expectStatementRejection(() => readPdfText(buildBlankPdf(MAX_PDF_PAGES + 1)), ErrorCode.UnsupportedFile);
  });

  it('rejects a PDF without a text layer, such as a scan', async () => {
    await expectStatementRejection(() => readPdfText(buildBlankPdf(1)), ErrorCode.UnknownFormat);
  });
});
