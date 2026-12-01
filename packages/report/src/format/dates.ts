import type { IsoDate } from '@statement/core';

const ISO_DATE_PATTERN = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/;

interface DateParts {
  readonly year: string;
  readonly month: string;
  readonly day: string;
}

/** Row date: "dd.MM". Reads the ISO string directly, so no time zone can shift the day. */
export function formatDayMonth(date: IsoDate): string {
  const { day, month } = splitIsoDate(date);
  return `${day}.${month}`;
}

/** Lede and card date: "dd.MM.yyyy". */
export function formatFullDate(date: IsoDate): string {
  const { day, month, year } = splitIsoDate(date);
  return `${day}.${month}.${year}`;
}

function splitIsoDate(date: IsoDate): DateParts {
  const groups = ISO_DATE_PATTERN.exec(date)?.groups;
  if (!groups?.['year'] || !groups['month'] || !groups['day']) {
    throw new TypeError('expected a yyyy-MM-dd date');
  }
  return { year: groups['year'], month: groups['month'], day: groups['day'] };
}
