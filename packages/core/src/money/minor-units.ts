import { UnknownFormatError } from '../errors/statement-error.js';

/** Agorot per shekel, and minor units per major unit for every currency the app handles. */
export const MINOR_UNITS_PER_MAJOR = 100;

/** Largest gap between `value * 100` and an integer that still counts as two decimals. */
const TWO_DECIMALS_TOLERANCE = 1e-6;
const FRACTION_DIGITS = 2;
const THOUSANDS_SEPARATOR = ',';
const AMOUNT_TEXT_PATTERN = /^(?<sign>-?)(?<whole>\d{1,3}(?:,\d{3})+|\d+)(?:\.(?<fraction>\d{1,2}))?$/;

/**
 * Convert a spreadsheet number with at most two decimals to integer minor units (agorot).
 * Throws on more decimals, since rounding them away would hide a format change.
 */
export function toMinorUnits(value: number): number {
  const scaled = value * MINOR_UNITS_PER_MAJOR;
  const rounded = Math.round(scaled);
  if (!Number.isFinite(value) || Math.abs(scaled - rounded) > TWO_DECIMALS_TOLERANCE) {
    throw new UnknownFormatError('amount has more than two decimals');
  }
  if (!Number.isSafeInteger(rounded)) {
    throw new UnknownFormatError('amount is out of range');
  }
  return rounded === 0 ? 0 : rounded;
}

/**
 * Parse an amount written as text ("3,969.03", "20,000", "-12.5") into minor units without
 * passing through a float. Returns undefined when the text is not a plain amount.
 */
export function parseAmountText(text: string): number | undefined {
  const groups = AMOUNT_TEXT_PATTERN.exec(text)?.groups;
  if (!groups) {
    return undefined;
  }
  const wholeUnits = Number((groups['whole'] ?? '').replaceAll(THOUSANDS_SEPARATOR, ''));
  const fractionUnits = Number((groups['fraction'] ?? '').padEnd(FRACTION_DIGITS, '0'));
  const magnitude = wholeUnits * MINOR_UNITS_PER_MAJOR + fractionUnits;
  return groups['sign'] === '-' && magnitude !== 0 ? -magnitude : magnitude;
}

/** Sum integer minor units; refuses non-integers so a float can never slip into a total. */
export function sumMinorUnits(values: readonly number[]): number {
  let total = 0;
  for (const value of values) {
    if (!Number.isSafeInteger(value)) {
      throw new TypeError('sumMinorUnits accepts integer minor units only');
    }
    total += value;
  }
  return total;
}
