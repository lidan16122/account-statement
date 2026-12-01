import { Currency, type KnownCurrency } from '../enums/currency.js';
import type { CurrencyCode, MinorUnits } from '../types/statement.types.js';
import { parseAmountText } from './minor-units.js';

/** Currency symbols the exports use, mapped to ISO 4217 codes. */
const CURRENCY_BY_SYMBOL: Readonly<Record<string, KnownCurrency>> = {
  '₪': Currency.ILS,
  $: Currency.USD,
  '€': Currency.EUR,
  '£': Currency.GBP,
};

const ISO_CODE_PATTERN = /^[A-Z]{3}$/;
const CURRENCY_TEXT_PATTERN = /^(?<symbol>[₪$€£])\s*(?<amount>\S+)$/;

/** Map a currency symbol (or an ISO code) to its ISO code; undefined when unknown. */
export function toCurrencyCode(text: string): CurrencyCode | undefined {
  const known = CURRENCY_BY_SYMBOL[text];
  if (known !== undefined) {
    return known;
  }
  return ISO_CODE_PATTERN.test(text) ? text : undefined;
}

/** An amount written with its currency symbol, as in "₪ 3,969.03" or "₪20.00". */
export interface CurrencyAmount {
  readonly currency: CurrencyCode;
  readonly amount: MinorUnits;
}

/** Parse "₪ 3,969.03"-style text into currency and minor units; undefined when it isn't one. */
export function parseCurrencyText(text: string): CurrencyAmount | undefined {
  const groups = CURRENCY_TEXT_PATTERN.exec(text)?.groups;
  const currency = toCurrencyCode(groups?.['symbol'] ?? '');
  const amount = parseAmountText(groups?.['amount'] ?? '');
  if (currency === undefined || amount === undefined) {
    return undefined;
  }
  return { currency, amount };
}
