import { Currency } from '../../enums/currency.js';
import { UnknownFormatError } from '../../errors/statement-error.js';
import type { ChargedTransaction, MinorUnits, ParsedStatement, PendingTransaction } from '../../types/statement.types.js';
import type { SheetGrid } from '../../xlsx/read-sheet-grid.js';
import { findRowWithCell, type GridRows } from './grid-cells.js';
import { parseStatementHeader } from './header-parser.js';
import { CHARGED_COLUMNS, PENDING_COLUMNS, SectionTitle, SHEET_TITLE } from './isracard-labels.js';
import { mapChargedRow, mapPendingRow, readAmount } from './row-mapper.js';
import { readSection } from './section-reader.js';

interface Section<T> {
  readonly transactions: readonly T[];
  readonly total: MinorUnits;
}

const NO_PENDING: Section<PendingTransaction> = { transactions: [], total: 0 };

/**
 * Parse an Isracard "פירוט עסקאות" export into a statement. Sections are found by their
 * titles and columns by their header text, never by position. Throws UnknownFormatError
 * when the layout is not recognized. Totals are checked later, by verifyTotals.
 */
export function parseIsracardStatement(grid: SheetGrid): ParsedStatement {
  const { rows } = grid;
  if (findRowWithCell(rows, SHEET_TITLE) === undefined) {
    throw new UnknownFormatError('not an Isracard transactions export');
  }
  const chargedTitleRow = findRowWithCell(rows, SectionTitle.Charged);
  if (chargedTitleRow === undefined) {
    throw new UnknownFormatError('charged transactions section is missing');
  }
  const pendingTitleRow = findRowWithCell(rows, SectionTitle.Pending);
  const header = parseStatementHeader(rows.slice(0, Math.min(chargedTitleRow, pendingTitleRow ?? chargedTitleRow)));
  const charged = readChargedSection(rows, chargedTitleRow);
  const pending = pendingTitleRow === undefined ? NO_PENDING : readPendingSection(rows, pendingTitleRow);
  return {
    header,
    charged: charged.transactions,
    chargedSectionTotal: charged.total,
    pending: pending.transactions,
    pendingSectionTotal: pending.total,
  };
}

function readChargedSection(rows: GridRows, titleRow: number): Section<ChargedTransaction> {
  const table = readSection(rows, titleRow, CHARGED_COLUMNS);
  const transactions = table.dataRows.map((row) => mapChargedRow(row, table.columns));
  assertUniqueVouchers(transactions);
  assertChargedInShekels(transactions);
  return { transactions, total: readAmount(table.totalRow[table.columns.chargedAmount]) };
}

function readPendingSection(rows: GridRows, titleRow: number): Section<PendingTransaction> {
  const table = readSection(rows, titleRow, PENDING_COLUMNS);
  const transactions = table.dataRows.map((row) => mapPendingRow(row, table.columns));
  return { transactions, total: readAmount(table.totalRow[table.columns.originalAmount]) };
}

function assertUniqueVouchers(transactions: readonly ChargedTransaction[]): void {
  const ids = new Set(transactions.map((transaction) => transaction.id));
  if (ids.size !== transactions.length) {
    throw new UnknownFormatError('voucher numbers are not unique');
  }
}

/** The month's total is a sum in shekels, so a row charged in another currency can't be added. */
function assertChargedInShekels(transactions: readonly ChargedTransaction[]): void {
  if (transactions.some((transaction) => transaction.chargeCurrency !== Currency.ILS)) {
    throw new UnknownFormatError('a charged amount is not in shekels');
  }
}
