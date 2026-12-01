import { describe, it } from 'vitest';
import { ErrorCode } from '../../src/enums/error-code.js';
import { parseIsracardStatement } from '../../src/parsing/isracard/isracard-parser.js';
import type { CellValue } from '../../src/xlsx/read-sheet-grid.js';
import { buildIsracardFixtureRows } from '../fixtures/isracard-fixture-rows.js';
import { expectStatementError, indexOfRowContaining, toGrid } from '../helpers/fixtures.js';

const FIRST_CHARGED_VOUCHER = '900100001';
const CHARGED_AMOUNT_COLUMN = 4;
const CHARGE_CURRENCY_COLUMN = 5;
const VOUCHER_COLUMN = 6;

function mutateRows(mutate: (rows: CellValue[][]) => void): CellValue[][] {
  const rows = buildIsracardFixtureRows();
  mutate(rows);
  return rows;
}

function firstChargedRow(rows: CellValue[][]): CellValue[] {
  return rows[indexOfRowContaining(rows, FIRST_CHARGED_VOUCHER)] ?? [];
}

function expectUnknownFormat(mutate: (rows: CellValue[][]) => void): void {
  expectStatementError(() => parseIsracardStatement(toGrid(mutateRows(mutate))), ErrorCode.UnknownFormat);
}

describe('parseIsracardStatement rejects layouts it does not recognize', () => {
  it('rejects a sheet without the export title', () => {
    expectUnknownFormat((rows) => {
      rows[indexOfRowContaining(rows, 'נובמבר 2026')] = [null, null, 'נובמבר 2026'];
    });
  });

  it('rejects a sheet without the charged section', () => {
    expectUnknownFormat((rows) => {
      rows[indexOfRowContaining(rows, 'עסקאות למועד חיוב')] = ['עסקאות'];
    });
  });

  it('rejects a charged section missing a required column', () => {
    expectUnknownFormat((rows) => {
      const header = rows[indexOfRowContaining(rows, "מס' שובר")] ?? [];
      header[CHARGED_AMOUNT_COLUMN] = 'סכום';
    });
  });

  it('rejects a section without a total row', () => {
    expectUnknownFormat((rows) => {
      rows.splice(indexOfRowContaining(rows, 'סה"כ חיוב'), 1);
    });
  });

  it('rejects a date that is not dd.MM.yy', () => {
    expectUnknownFormat((rows) => {
      firstChargedRow(rows)[0] = '2026-10-30';
    });
  });

  it('rejects an amount stored as text', () => {
    expectUnknownFormat((rows) => {
      firstChargedRow(rows)[CHARGED_AMOUNT_COLUMN] = '38.50';
    });
  });

  it('rejects an amount with more than two decimals', () => {
    expectUnknownFormat((rows) => {
      firstChargedRow(rows)[CHARGED_AMOUNT_COLUMN] = 38.505;
    });
  });

  it('rejects an unknown currency symbol', () => {
    expectUnknownFormat((rows) => {
      firstChargedRow(rows)[3] = '¥';
    });
  });

  it('rejects a charged amount in a currency other than shekels', () => {
    expectUnknownFormat((rows) => {
      firstChargedRow(rows)[CHARGE_CURRENCY_COLUMN] = '$';
    });
  });

  it('rejects duplicate voucher numbers', () => {
    expectUnknownFormat((rows) => {
      const second = rows[indexOfRowContaining(rows, '900100002')] ?? [];
      second[VOUCHER_COLUMN] = FIRST_CHARGED_VOUCHER;
    });
  });

  it('rejects a header without the total to charge', () => {
    expectUnknownFormat((rows) => {
      const cardRow = rows[indexOfRowContaining(rows, '9876')] ?? [];
      cardRow[7] = null;
    });
  });

  it('rejects a header without the billing month', () => {
    expectUnknownFormat((rows) => {
      rows[indexOfRowContaining(rows, 'נובמבר 2026')] = ['פירוט עסקאות'];
    });
  });
});
