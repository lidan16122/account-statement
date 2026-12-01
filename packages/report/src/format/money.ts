import { Currency, MINOR_UNITS_PER_MAJOR, type CurrencyCode, type MinorUnits } from '@statement/core';

/** U+2212, the typographic minus the design uses before negative amounts. */
export const MINUS_SIGN = '−';

const SYMBOL_BY_CURRENCY: Readonly<Record<string, string>> = {
  [Currency.ILS]: '₪',
  [Currency.USD]: '$',
  [Currency.EUR]: '€',
  [Currency.GBP]: '£',
};

const FRACTION_DIGITS = 2;
const THOUSANDS_GROUP = /\B(?=(\d{3})+(?!\d))/g;
const THOUSANDS_SEPARATOR = ',';

/**
 * Format integer minor units as "₪1,234.56" or "−₪129.90". Works on integers only, so
 * the amount never passes through a float. Unknown currencies use their ISO code and a space.
 */
export function formatMoney(amount: MinorUnits, currency: CurrencyCode): string {
  if (!Number.isSafeInteger(amount)) {
    throw new TypeError('formatMoney expects integer minor units');
  }
  const magnitude = Math.abs(amount);
  const major = String(Math.trunc(magnitude / MINOR_UNITS_PER_MAJOR)).replace(THOUSANDS_GROUP, THOUSANDS_SEPARATOR);
  const minor = String(magnitude % MINOR_UNITS_PER_MAJOR).padStart(FRACTION_DIGITS, '0');
  const sign = amount < 0 ? MINUS_SIGN : '';
  return `${sign}${currencyPrefix(currency)}${major}.${minor}`;
}

function currencyPrefix(currency: CurrencyCode): string {
  return SYMBOL_BY_CURRENCY[currency] ?? `${currency} `;
}
