import { describe, expect, it } from 'vitest';
import { ErrorCode } from '../../src/enums/error-code.js';
import { parseIsracardPdfStatement } from '../../src/parsing/isracard-pdf/isracard-pdf-parser.js';
import { readPdfText } from '../../src/pdf/read-pdf-text.js';
import type { ChargedTransaction } from '../../src/types/statement.types.js';
import {
  approximateTextWidth,
  buildPdfFixtureText,
  formatPdfAmount,
  layoutIsracardPdfFixture,
  PDF_FIXTURE_ABROAD_TOTAL,
  PDF_FIXTURE_CHARGE_DATE,
  PDF_FIXTURE_DOMESTIC_NET_TOTAL,
  PDF_FIXTURE_HOLDER,
  PDF_FIXTURE_TOTAL,
  toPdfText,
  type FixtureRun,
} from '../fixtures/isracard-pdf-fixture.js';
import { expectStatementError, PDF_SAMPLE_FIXTURE, readFixtureBytes } from '../helpers/fixtures.js';

const statement = parseIsracardPdfStatement(buildPdfFixtureText());

function row(id: string): ChargedTransaction {
  const found = statement.charged.find((transaction) => transaction.id === id);
  if (!found) {
    throw new Error(`no row ${id}`);
  }
  return found;
}

function parseMutated(mutate: (runs: FixtureRun[]) => FixtureRun[]) {
  return parseIsracardPdfStatement(toPdfText(mutate(layoutIsracardPdfFixture(approximateTextWidth))));
}

function expectRejected(mutate: (runs: FixtureRun[]) => FixtureRun[], code: ErrorCode): void {
  expectStatementError(() => parseMutated(mutate), code);
}

/** Every run on the line of the first visible run with this text. */
function withoutLineOf(runs: FixtureRun[], text: string, page: number): FixtureRun[] {
  const anchor = runs.find((candidate) => candidate.page === page && candidate.text === text);
  return runs.filter((candidate) => candidate.page !== page || candidate.y !== anchor?.y);
}

function replaceText(runs: FixtureRun[], from: string, to: string): FixtureRun[] {
  return runs.map((candidate) => (candidate.text === from ? { ...candidate, text: to } : candidate));
}

describe('parseIsracardPdfStatement', () => {
  it('reads the header box, and the holder from the line under the address label', () => {
    expect(statement.header).toEqual({
      issuer: 'isracard',
      cardName: 'כרטיס אשראי לאומי',
      last4: '1234',
      holder: PDF_FIXTURE_HOLDER,
      billingMonth: '2026-11',
      billingMonthLabel: 'נובמבר 2026',
      chargeDate: PDF_FIXTURE_CHARGE_DATE,
      isFinal: true,
      creditLimit: 2_000_000,
      creditLimitScope: 'כל כרטיסי ישראכרט בחשבון בבנק לאומי',
      creditRemaining: 1_456_790,
      headerTotal: PDF_FIXTURE_TOTAL,
    });
  });

  it('adds the abroad total and the domestic total after discounts into one month total, with no pending section', () => {
    expect(PDF_FIXTURE_TOTAL).toBe(154_366);
    expect(statement.chargedSectionTotal).toBe(PDF_FIXTURE_TOTAL);
    expect(statement.charged.reduce((sum, transaction) => sum + transaction.chargedAmount, 0)).toBe(PDF_FIXTURE_TOTAL);
    expect(statement.pending).toEqual([]);
    expect(statement.pendingSectionTotal).toBe(0);
  });

  it('reads abroad purchases across the page break and skips their city and fee lines', () => {
    const abroad = statement.charged.filter((transaction) => transaction.id.startsWith('abroad-'));
    expect(abroad.map((transaction) => [transaction.id, transaction.purchaseDate, transaction.merchant])).toEqual([
      ['abroad-1', '2026-10-05', 'AIRALO'],
      ['abroad-2', '2026-10-12', 'BOOKING.COM HOTEL'],
      ['abroad-3', '2026-10-20', 'STEAM PURCHASE'],
      ['abroad-4', '2026-10-25', 'SPOTIFY'],
      ['abroad-5', '2026-10-28', 'ZARA.COM'],
    ]);
    expect(abroad.reduce((sum, transaction) => sum + transaction.chargedAmount, 0)).toBe(PDF_FIXTURE_ABROAD_TOTAL);
  });

  it('reads an original amount with its currency on either side, and charges in shekels', () => {
    expect(row('abroad-1')).toMatchObject({ originalAmount: 900, originalCurrency: 'USD', chargedAmount: 3321, chargeCurrency: 'ILS' });
    expect(row('abroad-2')).toMatchObject({ originalAmount: 12_000, originalCurrency: 'EUR', chargedAmount: 46_740 });
    expect(row('abroad-3')).toMatchObject({ originalAmount: 4500, originalCurrency: 'ILS', chargedAmount: 4500 });
    expect(row('abroad-4')).toMatchObject({ chargedAmount: 4525, flags: [], rawDetails: [] });
  });

  it('reads a credit as a refund, with its minus before or after the number', () => {
    expect(row('abroad-5')).toMatchObject({ originalAmount: -2000, chargedAmount: -7840, isRefund: true });
    expect(row('domestic-7')).toMatchObject({ merchant: 'זארה', originalAmount: -12_990, chargedAmount: -12_990, isRefund: true });
  });

  it('reads domestic rows in the notice order, Hebrew and Latin merchants alike', () => {
    expect(statement.charged.filter((transaction) => transaction.id.startsWith('domestic-')).map((transaction) => transaction.merchant)).toEqual([
      'קפה ארומה דיזנגוף',
      'פרטנר תקשורת',
      'הוט מובייל',
      'אל על נתיבי אויר',
      'שופרסל דיל',
      'PAYBOX',
      'זארה',
      'סופר-פארם',
    ]);
  });

  it('takes a club discount off its row, as the xlsx export does, reading a detail that wraps onto the next line', () => {
    expect(row('domestic-5')).toMatchObject({ originalAmount: 11_240, chargedAmount: 10_116, flags: ['discount'], discountAmount: 1124 });
  });

  it('reads installments and standing orders, and keeps any other detail raw', () => {
    expect(row('domestic-4')).toMatchObject({ originalAmount: 184_000, chargedAmount: 61_334, installment: { number: 1, total: 3 } });
    expect(row('domestic-3')).toMatchObject({ flags: ['standingOrder'] });
    expect(row('domestic-6')).toMatchObject({ flags: [], rawDetails: ['ל: דנה לוי'] });
    expect(row('domestic-1')).toMatchObject({ flags: [], rawDetails: [] });
  });

  it('reads the dateless fee block as one row dated on the charge date', () => {
    expect(row('fee-1')).toEqual({
      id: 'fee-1',
      purchaseDate: PDF_FIXTURE_CHARGE_DATE,
      merchant: 'עמלת רכישת מט"ח בארץ',
      originalAmount: 1180,
      originalCurrency: 'ILS',
      chargedAmount: 1180,
      chargeCurrency: 'ILS',
      isRefund: false,
      flags: [],
      rawDetails: ['10.00 ₪', '1.80 ₪ מע"מ 18.00%', 'סה"כ כולל מע"מ'],
    });
  });

  it('ignores text in the margins, such as ads and page numbers', () => {
    expect(statement.charged.some((transaction) => transaction.merchant.includes('פרסומת'))).toBe(false);
  });

  it('reads the generated PDF exactly as its laid-out runs', async () => {
    expect(parseIsracardPdfStatement(await readPdfText(readFixtureBytes(PDF_SAMPLE_FIXTURE)))).toEqual(statement);
  });

  it('reads a notice with no abroad purchases', () => {
    const domesticOnly = parseMutated((runs) => runs.filter((candidate) => isPageHeader(candidate) || !isAbroadSection(candidate)));
    expect(domesticOnly.charged.every((transaction) => !transaction.id.startsWith('abroad-'))).toBe(true);
    expect(domesticOnly.chargedSectionTotal).toBe(PDF_FIXTURE_DOMESTIC_NET_TOTAL);
  });
});

/** The abroad section spans page 1 below the address block and page 2 above the domestic title. */
function isAbroadSection(run: FixtureRun): boolean {
  return (run.page === 0 && run.y >= 225 && run.y < 800) || (run.page === 1 && run.y < 225);
}

function isPageHeader(run: FixtureRun): boolean {
  return run.y < 50;
}

describe('parseIsracardPdfStatement rejects', () => {
  it('a PDF that is not the charge notice', () => {
    expectRejected((runs) => runs.filter((candidate) => candidate.text !== 'ישראכרט'), ErrorCode.UnknownFormat);
  });

  it('a notice with no transaction section', () => {
    expectRejected((runs) => replaceText(replaceText(runs, 'רכישות', 'מידע'), 'עסקות', 'מידע'), ErrorCode.UnknownFormat);
  });

  it('a section header missing a column', () => {
    expectRejected((runs) => runs.filter((candidate) => candidate.text !== 'שער'), ErrorCode.UnknownFormat);
  });

  it('a section that ends without its total line', () => {
    expectRejected((runs) => withoutLineOf(runs, 'סה"כ', 1), ErrorCode.UnknownFormat);
  });

  it('a row whose charged amount is not a number', () => {
    expectRejected((runs) => replaceText(runs, formatPdfAmount(3321), '33.2'), ErrorCode.UnknownFormat);
  });

  it('a notice whose title line carries no charge date', () => {
    const isTitleDate = (candidate: FixtureRun) => candidate.page === 0 && candidate.y === 60 && candidate.text === '02/11/26';
    expectRejected((runs) => runs.filter((candidate) => !isTitleDate(candidate)), ErrorCode.UnknownFormat);
  });

  it('a section whose rows do not add up to its total line', () => {
    expectStatementError(() => parseIsracardPdfStatement(buildPdfFixtureText({ abroadTotalDelta: 100 })), ErrorCode.TotalsMismatch);
  });

  it('discounts that do not account for the net total', () => {
    expectRejected(
      (runs) => replaceText(runs, formatPdfAmount(PDF_FIXTURE_DOMESTIC_NET_TOTAL), formatPdfAmount(PDF_FIXTURE_DOMESTIC_NET_TOTAL + 100)),
      ErrorCode.TotalsMismatch,
    );
  });
});
