import { describe, expect, it } from 'vitest';
import { parseIsracardStatement } from '../../src/parsing/isracard/isracard-parser.js';
import type { ChargedTransaction } from '../../src/types/statement.types.js';
import { readSheetGrid } from '../../src/xlsx/read-sheet-grid.js';
import { buildIsracardFixtureRows } from '../fixtures/isracard-fixture-rows.js';
import { indexOfRowContaining, readFixtureBytes, SAMPLE_FIXTURE, toGrid } from '../helpers/fixtures.js';

const plain = { originalCurrency: 'ILS', chargeCurrency: 'ILS', isRefund: false, flags: [], rawDetails: [] } as const;

const EXPECTED_CHARGED: ChargedTransaction[] = [
  { ...plain, id: '900100001', purchaseDate: '2026-10-30', merchant: 'קפה ארומה דיזנגוף', originalAmount: 3850, chargedAmount: 3850 },
  { ...plain, id: '900100002', purchaseDate: '2026-10-28', merchant: 'דמי כרטיס', originalAmount: 2000, chargedAmount: 0, flags: ['discount'], discountAmount: 2000 },
  { ...plain, id: '900100003', purchaseDate: '2026-10-27', merchant: 'AIRALO', originalAmount: 900, originalCurrency: 'USD', chargedAmount: 3321, flags: ['foreignWebsite'] },
  { ...plain, id: '900100004', purchaseDate: '2026-10-25', merchant: 'NETFLIX.COM', originalAmount: 5490, chargedAmount: 5490, flags: ['foreignWebsite', 'standingOrder'] },
  { ...plain, id: '900100005', purchaseDate: '2026-10-24', merchant: 'שופרסל דיל', originalAmount: 11240, chargedAmount: 11240 },
  { ...plain, id: '900100006', purchaseDate: '2026-10-24', merchant: 'שופרסל דיל', originalAmount: 11240, chargedAmount: 11240 },
  { ...plain, id: '900100007', purchaseDate: '2026-10-22', merchant: 'ZARA', originalAmount: -12990, chargedAmount: -12990, isRefund: true },
  { ...plain, id: '900100008', purchaseDate: '2026-10-20', merchant: 'אל על נתיבי אויר', originalAmount: 184000, chargedAmount: 61334, installment: { number: 1, total: 3 } },
  { ...plain, id: '900100009', purchaseDate: '2026-10-18', merchant: 'סטודיו נועה', originalAmount: 18000, chargedAmount: 18000, rawDetails: ['עסקה טלפונית'] },
  { ...plain, id: '900100010', purchaseDate: '2026-10-15', merchant: 'פז חברת נפט בע"מ', originalAmount: 23015, chargedAmount: 23015 },
  { ...plain, id: '900100011', purchaseDate: '2026-10-14', merchant: 'פרטנר תקשורת', originalAmount: 9900, chargedAmount: 9900, flags: ['standingOrder'] },
  { ...plain, id: '900100012', purchaseDate: '2026-10-12', merchant: 'סופר-פארם', originalAmount: 8740, chargedAmount: 8740 },
  { ...plain, id: '900100013', purchaseDate: '2026-10-10', merchant: 'העברה בBIT', originalAmount: 15000, chargedAmount: 15000 },
  { ...plain, id: '900100014', purchaseDate: '2026-10-08', merchant: 'צומת ספרים', originalAmount: 7990, chargedAmount: 7990 },
  { ...plain, id: '900100015', purchaseDate: '2026-10-05', merchant: 'פזגז שירותים', originalAmount: 4500, chargedAmount: 4500 },
];

describe('parseIsracardStatement on the generated fixture', () => {
  const statement = parseIsracardStatement(readSheetGrid(readFixtureBytes(SAMPLE_FIXTURE)));

  it('reads every header field, with amounts as integer agorot', () => {
    expect(statement.header).toEqual({
      issuer: 'isracard',
      cardName: 'טיטניום - פרימיום',
      last4: '9876',
      holder: 'ישראלה ישראלי',
      billingMonth: '2026-11',
      billingMonthLabel: 'נובמבר 2026',
      chargeDate: '2026-11-02',
      isFinal: false,
      creditLimit: 1_500_000,
      creditRemaining: 987_654,
      creditLimitScope: 'כל כרטיסי ישראכרט בחשבון בבנק לאומי',
      headerTotal: 170_630,
    });
  });

  it('reads every charged row with its flags, discount, installment, refund and raw details', () => {
    expect(statement.charged).toEqual(EXPECTED_CHARGED);
  });

  it('keeps two identical same-day rows apart by voucher number', () => {
    const twins = statement.charged.filter((row) => row.merchant === 'שופרסל דיל');
    expect(twins.map((row) => row.id)).toEqual(['900100005', '900100006']);
  });

  it('reads the charged section total row', () => {
    expect(statement.chargedSectionTotal).toBe(170_630);
  });

  it('reads the pending row and its total separately from the charged rows', () => {
    expect(statement.pending).toEqual([
      { purchaseDate: '2026-10-31', merchant: 'שוק העיר', originalAmount: 6400, originalCurrency: 'ILS' },
    ]);
    expect(statement.pendingSectionTotal).toBe(6400);
  });
});

describe('parseIsracardStatement layout tolerance', () => {
  it('finds sections by title even when rows shift down', () => {
    const rows = [[], [], ...buildIsracardFixtureRows()];
    expect(parseIsracardStatement(toGrid(rows)).charged).toHaveLength(EXPECTED_CHARGED.length);
  });

  it('maps columns by header text when the charged columns are reordered', () => {
    const rows = buildIsracardFixtureRows();
    const headerIndex = indexOfRowContaining(rows, "מס' שובר");
    const totalIndex = indexOfRowContaining(rows, 'סה"כ חיוב');
    const width = rows[headerIndex]?.length ?? 0;
    for (let index = headerIndex; index <= totalIndex; index += 1) {
      const row = rows[index] ?? [];
      rows[index] = Array.from({ length: width }, (_, column) => row[width - 1 - column] ?? null);
    }
    expect(parseIsracardStatement(toGrid(rows)).charged).toEqual(EXPECTED_CHARGED);
  });

  it('accepts gershayim in the total row label', () => {
    const rows = buildIsracardFixtureRows();
    const totalRow = rows[indexOfRowContaining(rows, 'סה"כ חיוב')] ?? [];
    totalRow[1] = 'סה״כ חיוב לתאריך 02.11.26';
    expect(parseIsracardStatement(toGrid(rows)).chargedSectionTotal).toBe(170_630);
  });

  it('treats a file without a pending section as having no pending rows', () => {
    const rows = buildIsracardFixtureRows();
    const start = indexOfRowContaining(rows, 'עסקאות שטרם נקלטו');
    rows.splice(start, indexOfRowContaining(rows, 'סה"כ עסקאות שטרם') - start + 1);
    const statement = parseIsracardStatement(toGrid(rows));
    expect(statement.pending).toEqual([]);
    expect(statement.pendingSectionTotal).toBe(0);
  });

  it('marks the charge as final when the "not final" note is absent', () => {
    const rows = buildIsracardFixtureRows();
    const creditRow = rows[indexOfRowContaining(rows, 'החיוב אינו סופי')] ?? [];
    creditRow[7] = null;
    expect(parseIsracardStatement(toGrid(rows)).header.isFinal).toBe(true);
  });
});
