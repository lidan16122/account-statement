import { describe, expect, it } from 'vitest';
import { createSeedCategorizer } from '../../src/categorize/categorizer.js';
import { ErrorCode } from '../../src/enums/error-code.js';
import { parseIsracardStatement } from '../../src/parsing/isracard/isracard-parser.js';
import { buildReportModel, calculateShare } from '../../src/report-model/build-report-model.js';
import { createReportModelFromXlsx } from '../../src/report-model/create-report-model.js';
import { verifyTotals } from '../../src/report-model/totals-check.js';
import type { ParsedStatement } from '../../src/types/statement.types.js';
import { buildIsracardFixtureRows } from '../fixtures/isracard-fixture-rows.js';
import { expectStatementError, MISMATCH_FIXTURE, readFixtureBytes, SAMPLE_FIXTURE, toGrid } from '../helpers/fixtures.js';

const categorizer = createSeedCategorizer();
const model = createReportModelFromXlsx(readFixtureBytes(SAMPLE_FIXTURE), 'statement.xlsx', categorizer);

function categoryById(id: string) {
  const category = model.categories.find((candidate) => candidate.id === id);
  if (!category) {
    throw new Error(`no category ${id}`);
  }
  return category;
}

describe('totals check', () => {
  it('rejects a file whose charged rows do not add up to the section total', () => {
    expectStatementError(
      () => createReportModelFromXlsx(readFixtureBytes(MISMATCH_FIXTURE), 'statement.xlsx', categorizer),
      ErrorCode.TotalsMismatch,
    );
  });

  it('rejects a file whose charged rows do not add up to the header total', () => {
    const statement = parseIsracardStatement(toGrid(buildIsracardFixtureRows({ headerTotalDelta: 1 })));
    expectStatementError(() => verifyTotals(statement), ErrorCode.TotalsMismatch);
  });

  it('returns the charged sum when both totals agree', () => {
    const statement: ParsedStatement = parseIsracardStatement(toGrid(buildIsracardFixtureRows()));
    expect(verifyTotals(statement)).toBe(170_630);
  });
});

describe('buildReportModel', () => {
  it('carries the header into the statement and marks the totals verified', () => {
    expect(model.schemaVersion).toBe(2);
    expect(model.statement).toEqual({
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
      sourceFileName: 'statement.xlsx',
    });
    expect(model.totals).toEqual({ charged: 170_630, transactionCount: 15, sourceTotal: 170_630, verified: true });
  });

  it('lists all nine categories in the fixed order, including empty ones', () => {
    expect(model.categories.map((category) => category.id)).toEqual([
      'travel', 'dining', 'fashion', 'grocery', 'transport', 'leisure', 'health', 'books', 'misc',
    ]);
    expect(model.categories.reduce((sum, category) => sum + category.count, 0)).toBe(15);
  });

  it('sums each category in agorot, refunds included, with its share of the month', () => {
    expect(categoryById('fashion')).toMatchObject({ total: -12_990, count: 1, share: calculateShare(-12_990, 170_630) });
    expect(categoryById('grocery')).toMatchObject({ total: 22_480, count: 2, share: 0.1317 });
    expect(categoryById('misc')).toMatchObject({ total: 47_400, count: 5 });
    expect(categoryById('travel')).toMatchObject({ total: 64_655, count: 2 });
  });

  it('sorts rows by purchase date then voucher, both descending', () => {
    expect(categoryById('grocery').transactions.map((row) => row.id)).toEqual(['900100006', '900100005']);
    const miscDates = categoryById('misc').transactions.map((row) => row.purchaseDate);
    expect(miscDates).toEqual([...miscDates].sort().reverse());
  });

  it('keeps categorization source per row and drops parser-only fields', () => {
    const airalo = categoryById('travel').transactions.find((row) => row.merchant === 'AIRALO');
    expect(airalo).toMatchObject({ categorySource: 'rule', originalCurrency: 'USD', flags: ['foreignWebsite'] });
    expect(airalo).not.toHaveProperty('rawDetails');
    expect(airalo).not.toHaveProperty('isRefund');
    expect(categoryById('misc').transactions.find((row) => row.merchant === 'סטודיו נועה')).toMatchObject({ categorySource: 'fallback' });
    expect(categoryById('fashion').transactions[0]).toMatchObject({ isRefund: true });
  });

  it('categorizes pending rows but keeps them out of every total', () => {
    expect(model.pending).toEqual({
      total: 6400,
      transactions: [
        { purchaseDate: '2026-10-31', merchant: 'שוק העיר', originalAmount: 6400, originalCurrency: 'ILS', categoryId: 'grocery', categorySource: 'rule', flags: [] },
      ],
    });
  });

  it('builds an empty-month model with zero totals and shares', () => {
    const statement = parseIsracardStatement(toGrid(buildIsracardFixtureRows()));
    const empty: ParsedStatement = { ...statement, charged: [], chargedSectionTotal: 0, header: { ...statement.header, headerTotal: 0 } };
    const emptyModel = buildReportModel(empty, categorizer, 'empty.xlsx');
    expect(emptyModel.totals).toMatchObject({ charged: 0, transactionCount: 0, verified: true });
    expect(emptyModel.categories.every((category) => category.total === 0 && category.share === 0)).toBe(true);
  });
});

describe('calculateShare', () => {
  it('rounds to four decimals with integer arithmetic', () => {
    expect(calculateShare(64_655, 388_356)).toBe(0.1665);
    expect(calculateShare(8740, 388_356)).toBe(0.0225);
    expect(calculateShare(1, 0)).toBe(0);
  });
});
