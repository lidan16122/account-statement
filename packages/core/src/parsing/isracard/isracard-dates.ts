import { UnknownFormatError } from '../../errors/statement-error.js';
import type { IsoDate, YearMonth } from '../../types/statement.types.js';
import { HEBREW_MONTHS } from './isracard-labels.js';

const SHORT_DATE_PATTERN = /^(?<day>\d{2})\.(?<month>\d{2})\.(?<year>\d{2})$/;
const MONTH_LABEL_PATTERN = new RegExp(`^(?<month>${HEBREW_MONTHS.join('|')}) (?<year>\\d{4})$`);
const CENTURY = 2000;
const DATE_PART_WIDTH = 2;
const YEAR_WIDTH = 4;

/** A billing month read from its Hebrew label. */
export interface BillingMonth {
  readonly year: number;
  readonly month: number;
  readonly label: string;
}

/** Parse a purchase date written as "dd.MM.yy" into an ISO date. */
export function parseShortDate(text: string): IsoDate {
  const groups = SHORT_DATE_PATTERN.exec(text)?.groups;
  if (!groups) {
    throw new UnknownFormatError('purchase date is not in dd.MM.yy format');
  }
  return toIsoDate(CENTURY + Number(groups['year']), Number(groups['month']), Number(groups['day']));
}

/** Read "דצמבר 2026" as a billing month; undefined when the text is not a month label. */
export function parseMonthLabel(text: string): BillingMonth | undefined {
  const groups = MONTH_LABEL_PATTERN.exec(text)?.groups;
  if (!groups) {
    return undefined;
  }
  const monthIndex = HEBREW_MONTHS.findIndex((name) => name === groups['month']);
  return { year: Number(groups['year']), month: monthIndex + 1, label: text };
}

/** Build a validated `yyyy-MM-dd`; throws when the day does not exist in that month. */
export function toIsoDate(year: number, month: number, day: number): IsoDate {
  const date = new Date(Date.UTC(year, month - 1, day));
  const isRealDate = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  if (!isRealDate) {
    throw new UnknownFormatError('date does not exist in the calendar');
  }
  return `${toYearMonth(year, month)}-${pad(day, DATE_PART_WIDTH)}`;
}

/** Format a year and month as `yyyy-MM`. */
export function toYearMonth(year: number, month: number): YearMonth {
  return `${pad(year, YEAR_WIDTH)}-${pad(month, DATE_PART_WIDTH)}`;
}

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}
