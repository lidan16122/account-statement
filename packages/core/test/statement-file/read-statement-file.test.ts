import { describe, expect, it } from 'vitest';
import { ErrorCode } from '../../src/enums/error-code.js';
import { StatementFormat } from '../../src/enums/statement-format.js';
import { findFormatByFileName, findFormatBySignature, hasSignatureOf } from '../../src/files/statement-file-type.js';
import { readStatementFile } from '../../src/statement-file/read-statement-file.js';
import { buildPdfFixtureText, PDF_FIXTURE_TOTAL } from '../fixtures/isracard-pdf-fixture.js';
import { expectStatementRejection, PDF_SAMPLE_FIXTURE, readFixtureBytes, SAMPLE_FIXTURE } from '../helpers/fixtures.js';

const xlsxBytes = readFixtureBytes(SAMPLE_FIXTURE);
const pdfBytes = readFixtureBytes(PDF_SAMPLE_FIXTURE);

describe('statement file types', () => {
  it.each([
    ['statement.xlsx', StatementFormat.Xlsx],
    ['STATEMENT.XLSX', StatementFormat.Xlsx],
    ['charges.pdf', StatementFormat.Pdf],
    ['charges.PDF', StatementFormat.Pdf],
    ['statement.xls', undefined],
    ['statement.csv', undefined],
    ['pdf', undefined],
  ])('finds the format of %j by its extension', (fileName, format) => {
    expect(findFormatByFileName(fileName)).toBe(format);
  });

  it('finds the format by the file signature', () => {
    expect(findFormatBySignature(xlsxBytes)).toBe(StatementFormat.Xlsx);
    expect(findFormatBySignature(pdfBytes)).toBe(StatementFormat.Pdf);
    expect(findFormatBySignature(new TextEncoder().encode('date,amount\n'))).toBeUndefined();
  });

  it('checks bytes against the format their name claims', () => {
    expect(hasSignatureOf(StatementFormat.Pdf, pdfBytes)).toBe(true);
    expect(hasSignatureOf(StatementFormat.Pdf, xlsxBytes)).toBe(false);
    expect(hasSignatureOf(StatementFormat.Xlsx, pdfBytes)).toBe(false);
  });
});

describe('readStatementFile', () => {
  it('reads the xlsx export', async () => {
    expect((await readStatementFile(xlsxBytes)).header.cardName).toBe('טיטניום - פרימיום');
  });

  it('reads the PDF notice with pdf.js by default', async () => {
    expect((await readStatementFile(pdfBytes)).chargedSectionTotal).toBe(PDF_FIXTURE_TOTAL);
  });

  it('reads PDF text through the source it is given, and never for an xlsx', async () => {
    const reads: Uint8Array[] = [];
    const source = async (bytes: Uint8Array) => {
      reads.push(bytes);
      return buildPdfFixtureText();
    };
    expect((await readStatementFile(pdfBytes, source)).chargedSectionTotal).toBe(PDF_FIXTURE_TOTAL);
    await readStatementFile(xlsxBytes, source);
    expect(reads).toEqual([pdfBytes]);
  });

  it('rejects a file that is neither format', async () => {
    await expectStatementRejection(() => readStatementFile(new TextEncoder().encode('date,amount\n')), ErrorCode.UnsupportedFile);
  });
});
