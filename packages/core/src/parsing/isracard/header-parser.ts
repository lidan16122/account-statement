import { Currency, Issuer } from '../../enums/currency.js';
import { UnknownFormatError } from '../../errors/statement-error.js';
import { parseCurrencyText } from '../../money/currency-text.js';
import type { MinorUnits, StatementHeader } from '../../types/statement.types.js';
import { cellComparableText, cellDisplayText, findCell, type GridRows } from './grid-cells.js';
import { parseMonthLabel, toIsoDate, toYearMonth, type BillingMonth } from './isracard-dates.js';
import {
  CARD_LINE_PATTERN,
  CHARGE_DATE_PATTERN,
  CREDIT_LIMIT_LABEL,
  CREDIT_LIMIT_SCOPE,
  CREDIT_REMAINING_LABEL,
  HOLDER_PREFIX,
  NOT_FINAL_MARKER,
} from './isracard-labels.js';

interface CardLine {
  readonly cardName: string;
  readonly last4: string;
  readonly headerTotal: MinorUnits;
}

/**
 * Read the header block (every row above the first section title). All header values are
 * text, including the amounts, and each one is found by its label or pattern.
 */
export function parseStatementHeader(rows: GridRows): StatementHeader {
  const billingMonth = findBillingMonth(rows);
  const creditLimit = findLabeledAmount(rows, CREDIT_LIMIT_LABEL);
  const creditRemaining = findLabeledAmount(rows, CREDIT_REMAINING_LABEL);
  return {
    issuer: Issuer.Isracard,
    ...findCardLine(rows),
    holder: findHolder(rows),
    billingMonth: toYearMonth(billingMonth.year, billingMonth.month),
    billingMonthLabel: billingMonth.label,
    chargeDate: findChargeDate(rows, billingMonth),
    isFinal: !findCell(rows, (text) => text.includes(NOT_FINAL_MARKER)),
    ...(creditLimit === undefined ? {} : { creditLimit, creditLimitScope: CREDIT_LIMIT_SCOPE }),
    ...(creditRemaining === undefined ? {} : { creditRemaining }),
  };
}

function findBillingMonth(rows: GridRows): BillingMonth {
  for (const row of rows) {
    for (const cell of row) {
      const month = parseMonthLabel(cellDisplayText(cell));
      if (month) {
        return month;
      }
    }
  }
  throw new UnknownFormatError('billing month label is missing');
}

function findCardLine(rows: GridRows): CardLine {
  for (const row of rows) {
    for (const cell of row) {
      const groups = CARD_LINE_PATTERN.exec(cellDisplayText(cell))?.groups;
      if (groups?.['cardName'] && groups['last4']) {
        return { cardName: groups['cardName'], last4: groups['last4'], headerTotal: findShekelAmountInRow(row) };
      }
    }
  }
  throw new UnknownFormatError('card name and last digits are missing');
}

function findShekelAmountInRow(row: GridRows[number]): MinorUnits {
  for (const cell of row) {
    const parsed = parseCurrencyText(cellDisplayText(cell));
    if (parsed?.currency === Currency.ILS) {
      return parsed.amount;
    }
  }
  throw new UnknownFormatError('header total is missing');
}

function findHolder(rows: GridRows): string {
  const found = findCell(rows, (text) => text.startsWith(HOLDER_PREFIX));
  const holder = found ? cellDisplayText(found.cell).slice(HOLDER_PREFIX.length).trim() : '';
  if (!holder) {
    throw new UnknownFormatError('card holder is missing');
  }
  return holder;
}

function findChargeDate(rows: GridRows, billingMonth: BillingMonth): string {
  const found = findCell(rows, (text) => CHARGE_DATE_PATTERN.test(text));
  const groups = found ? CHARGE_DATE_PATTERN.exec(found.text)?.groups : undefined;
  if (!groups) {
    throw new UnknownFormatError('charge date is missing');
  }
  return toIsoDate(billingMonth.year, Number(groups['month']), Number(groups['day']));
}

/** The amount in the first non-empty cell after `label` on the same row; undefined when absent. */
function findLabeledAmount(rows: GridRows, label: string): MinorUnits | undefined {
  const found = findCell(rows, (text) => text === label);
  if (!found) {
    return undefined;
  }
  const valueCell = rows[found.rowIndex]?.slice(found.columnIndex + 1).find((cell) => cellComparableText(cell) !== '');
  const parsed = parseCurrencyText(cellDisplayText(valueCell));
  if (!parsed) {
    throw new UnknownFormatError('credit amount next to its label is not an amount');
  }
  return parsed.amount;
}
