import { UnknownFormatError } from '../../errors/statement-error.js';
import { toCurrencyCode, type CurrencyAmount } from '../../money/currency-text.js';
import { parseAmountText } from '../../money/minor-units.js';
import type { IsoDate, MinorUnits } from '../../types/statement.types.js';
import { toIsoDate } from '../isracard/isracard-dates.js';

/** A date cell starts with "dd/MM/yy"; the abroad one adds a transaction-type letter after it. */
const LEADING_DATE_PATTERN = /^(?<day>\d{2})\/(?<month>\d{2})\/(?<year>\d{2})(?:\s|$)/;
const DATE_PATTERN = /^\d{2}\/\d{2}\/\d{2}$/;
/** "1,468.00", "-50.00" or "50.00-": a credit may carry its minus on either side. */
const AMOUNT_PATTERN = /^(?<leadingMinus>-?)(?<amount>[\d,]+\.\d{2})(?<trailingMinus>-?)$/;
/** An amount with its currency on either side, as in "$ 12.58", "39.90 ₪" or "8.00 €". */
const CURRENCY_AMOUNT_PATTERN = /^(?:(?<before>[₪$€£]|[A-Z]{3})\s*)?(?<amount>-?[\d,]+\.\d{2}-?)(?:\s*(?<after>[₪$€£]|[A-Z]{3}))?$/;
const MINUS = '-';
const CENTURY = 2000;

/** The ISO date a "dd/MM/yy" two-digit year stands for. */
export function toPdfIsoDate(day: string | undefined, month: string | undefined, year: string | undefined): IsoDate {
  return toIsoDate(CENTURY + Number(year), Number(month), Number(day));
}

/** The date a cell starts with; undefined when it does not start with one. */
export function findLeadingDate(text: string): IsoDate | undefined {
  const groups = LEADING_DATE_PATTERN.exec(text)?.groups;
  return groups ? toPdfIsoDate(groups['day'], groups['month'], groups['year']) : undefined;
}

/** True for a run that is a date or an amount, the marks of a data line. */
export function isValueText(text: string): boolean {
  return DATE_PATTERN.test(text) || AMOUNT_PATTERN.test(text);
}

/** Parse "1,468.00", "-50.00" or "50.00-" into minor units; undefined when the text is not one amount. */
export function parsePdfAmount(text: string): MinorUnits | undefined {
  const groups = AMOUNT_PATTERN.exec(text)?.groups;
  if (!groups || (groups['leadingMinus'] === MINUS && groups['trailingMinus'] === MINUS)) {
    return undefined;
  }
  const magnitude = parseAmountText(groups['amount'] ?? '');
  const isNegative = groups['leadingMinus'] === MINUS || groups['trailingMinus'] === MINUS;
  return magnitude !== undefined && isNegative && magnitude !== 0 ? -magnitude : magnitude;
}

/** Parse an amount written with its currency on either side; undefined when it is not one. */
export function parsePdfCurrencyAmount(text: string): CurrencyAmount | undefined {
  const groups = CURRENCY_AMOUNT_PATTERN.exec(text)?.groups;
  const symbol = groups?.['before'] ?? groups?.['after'];
  const hasOneSymbol = groups?.['before'] === undefined || groups['after'] === undefined;
  const currency = symbol === undefined ? undefined : toCurrencyCode(symbol);
  const amount = parsePdfAmount(groups?.['amount'] ?? '');
  if (!hasOneSymbol || currency === undefined || amount === undefined) {
    return undefined;
  }
  return { currency, amount };
}

/** An amount the row must have. Throws UnknownFormatError, naming the column, when it is missing or malformed. */
export function requirePdfAmount(text: string, columnName: string): MinorUnits {
  const amount = parsePdfAmount(text);
  if (amount === undefined) {
    throw new UnknownFormatError(`${columnName} is not an amount`);
  }
  return amount;
}

/** A merchant name the row must have. */
export function requireMerchant(text: string): string {
  if (text === '') {
    throw new UnknownFormatError('merchant name is empty');
  }
  return text;
}
