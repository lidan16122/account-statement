import { describe, expect, it } from 'vitest';
import { CATEGORY_CATALOG } from '../../src/categorize/category-catalog.js';
import { Categorizer } from '../../src/categorize/categorizer.js';
import { ErrorCode } from '../../src/enums/error-code.js';
import { parseIsracardStatement } from '../../src/parsing/isracard/isracard-parser.js';
import { buildReportModel, calculateShare } from '../../src/report-model/build-report-model.js';
import { createReportModelFromFile } from '../../src/report-model/create-report-model.js';
import { verifyTotals } from '../../src/report-model/totals-check.js';
import type { ParsedStatement } from '../../src/types/statement.types.js';
import { buildIsracardFixtureRows } from '../fixtures/isracard-fixture-rows.js';
import { PDF_FIXTURE_HOLDER, PDF_FIXTURE_TOTAL } from '../fixtures/isracard-pdf-fixture.js';
import { FailingSuggester, FIXTURE_CATEGORY_ANSWERS, RecordingSuggester } from '../helpers/fake-suggester.js';
import {
  expectStatementError,
  expectStatementRejection,
  MISMATCH_FIXTURE,
  PDF_MISMATCH_FIXTURE,
  PDF_SAMPLE_FIXTURE,
  readFixtureBytes,
  SAMPLE_FIXTURE,
  toGrid,
} from '../helpers/fixtures.js';

const categorizer = new Categorizer(new RecordingSuggester());
const model = await createReportModelFromFile(readFixtureBytes(SAMPLE_FIXTURE), 'statement.xlsx', categorizer);

function categoryById(id: string) {
  const category = model.categories.find((candidate) => candidate.id === id);
  if (!category) {
    throw new Error(`no category ${id}`);
  }
  return category;
}

describe('totals check', () => {
  it('rejects a file whose charged rows do not add up to the section total', async () => {
    await expectStatementRejection(
      () => createReportModelFromFile(readFixtureBytes(MISMATCH_FIXTURE), 'statement.xlsx', categorizer),
      ErrorCode.TotalsMismatch,
    );
  });

  it('never sends a file whose totals do not add up to the suggester', async () => {
    const suggester = new RecordingSuggester();
    await expectStatementRejection(
      () => createReportModelFromFile(readFixtureBytes(MISMATCH_FIXTURE), 'statement.xlsx', new Categorizer(suggester)),
      ErrorCode.TotalsMismatch,
    );
    expect(suggester.batches).toEqual([]);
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
    expect(model.schemaVersion).toBe(3);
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

  it('lists all twenty categories in the fixed order, including empty ones', () => {
    expect(model.categories.map((category) => category.id)).toEqual(CATEGORY_CATALOG.map((category) => category.id));
    expect(model.categories.filter((category) => category.count === 0).map((category) => category.id)).toEqual([
      'beauty', 'home', 'electronics', 'transport', 'pets', 'insurance', 'government', 'cash', 'forex',
    ]);
    expect(model.categories.reduce((sum, category) => sum + category.count, 0)).toBe(15);
  });

  it('sums each category in agorot, refunds included, with its share of the month', () => {
    expect(categoryById('fashion')).toMatchObject({ total: -12_990, count: 1, share: calculateShare(-12_990, 170_630) });
    expect(categoryById('grocery')).toMatchObject({ total: 22_480, count: 2, share: 0.1317 });
    expect(categoryById('misc')).toMatchObject({ total: 18_000, count: 2 });
    expect(categoryById('energy')).toMatchObject({ total: 23_015 + 4500, count: 2 });
    expect(categoryById('travel')).toMatchObject({ total: 64_655, count: 2 });
  });

  it('sorts rows by purchase date then voucher, both descending', () => {
    expect(categoryById('grocery').transactions.map((row) => row.id)).toEqual(['900100006', '900100005']);
    const miscDates = categoryById('misc').transactions.map((row) => row.purchaseDate);
    expect(miscDates).toEqual([...miscDates].sort().reverse());
  });

  it('keeps categorization source per row and drops parser-only fields', () => {
    const airalo = categoryById('travel').transactions.find((row) => row.merchant === 'AIRALO');
    expect(airalo).toMatchObject({ categorySource: 'llm', originalCurrency: 'USD', flags: ['foreignWebsite'] });
    expect(airalo).not.toHaveProperty('rawDetails');
    expect(airalo).not.toHaveProperty('isRefund');
    expect(categoryById('misc').transactions.find((row) => row.merchant === 'סטודיו נועה')).toMatchObject({ categorySource: 'fallback' });
    expect(categoryById('fashion').transactions[0]).toMatchObject({ isRefund: true });
  });

  it('categorizes pending rows but keeps them out of every total', () => {
    expect(model.pending).toEqual({
      total: 6400,
      transactions: [
        { purchaseDate: '2026-10-31', merchant: 'שוק העיר', originalAmount: 6400, originalCurrency: 'ILS', categoryId: 'grocery', categorySource: 'llm', flags: [] },
      ],
    });
  });

  it('builds an empty-month model with zero totals and shares', async () => {
    const statement = parseIsracardStatement(toGrid(buildIsracardFixtureRows()));
    const empty: ParsedStatement = { ...statement, charged: [], chargedSectionTotal: 0, header: { ...statement.header, headerTotal: 0 } };
    const emptyModel = await buildReportModel(empty, categorizer, 'empty.xlsx');
    expect(emptyModel.totals).toMatchObject({ charged: 0, transactionCount: 0, verified: true });
    expect(emptyModel.categories.every((category) => category.total === 0 && category.share === 0)).toBe(true);
  });
});

describe('buildReportModel and the suggester', () => {
  const statement = parseIsracardStatement(toGrid(buildIsracardFixtureRows()));
  const pendingRow = statement.pending[0]!;
  const withNewPending: ParsedStatement = { ...statement, pending: [{ ...pendingRow, merchant: 'גלריה  טסט ' }] };

  it('sends every charged and pending merchant in one batch, as deduplicated merchant keys', async () => {
    const suggester = new RecordingSuggester();
    await buildReportModel(withNewPending, new Categorizer(suggester), 'statement.xlsx');
    expect(suggester.batches).toHaveLength(1);
    expect(suggester.batches[0]).toHaveLength(15);
    expect(suggester.batches[0]).toContain('שופרסל דיל');
    expect(suggester.batches[0]?.at(-1)).toBe('גלריה טסט');
  });

  it('places the pending row by its own answer, outside every total', async () => {
    const suggester = new RecordingSuggester({ ...FIXTURE_CATEGORY_ANSWERS, 'גלריה טסט': 'leisure' });
    const built = await buildReportModel(withNewPending, new Categorizer(suggester), 'statement.xlsx');
    expect(built.pending.transactions[0]).toMatchObject({ categoryId: 'leisure', categorySource: 'llm' });
    expect(built.categories.find((category) => category.id === 'leisure')).toMatchObject({ total: 5490, count: 1 });
  });

  it('builds no model when the suggester fails', async () => {
    await expectStatementRejection(
      () => buildReportModel(statement, new Categorizer(new FailingSuggester()), 'statement.xlsx'),
      ErrorCode.CategorizationUnavailable,
    );
  });
});

describe('createReportModelFromFile with the PDF charge notice', () => {
  it('builds the same report model as from the xlsx, with verified totals', async () => {
    const pdfModel = await createReportModelFromFile(readFixtureBytes(PDF_SAMPLE_FIXTURE), 'charges.pdf', categorizer);
    expect(pdfModel.totals).toEqual({ charged: PDF_FIXTURE_TOTAL, transactionCount: 14, sourceTotal: PDF_FIXTURE_TOTAL, verified: true });
    expect(pdfModel.statement).toMatchObject({ holder: PDF_FIXTURE_HOLDER, billingMonth: '2026-11', isFinal: true, sourceFileName: 'charges.pdf' });
    expect(pdfModel.pending).toEqual({ total: 0, transactions: [] });
  });

  it('never sends a notice whose sections do not add up to the suggester', async () => {
    const suggester = new RecordingSuggester();
    await expectStatementRejection(
      () => createReportModelFromFile(readFixtureBytes(PDF_MISMATCH_FIXTURE), 'charges.pdf', new Categorizer(suggester)),
      ErrorCode.TotalsMismatch,
    );
    expect(suggester.batches).toEqual([]);
  });
});

describe('calculateShare', () => {
  it('rounds to four decimals with integer arithmetic', () => {
    expect(calculateShare(64_655, 388_356)).toBe(0.1665);
    expect(calculateShare(8740, 388_356)).toBe(0.0225);
    expect(calculateShare(1, 0)).toBe(0);
  });
});
