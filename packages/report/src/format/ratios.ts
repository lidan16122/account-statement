import { MINUS_SIGN } from './money.js';

/** The model's shares carry four decimals; the report shows one. */
const SHARE_SCALE = 10_000;
const SHARE_TO_TENTHS_OF_PERCENT = 10;
const PERCENT_DECIMALS = 1;
const PERCENT = 100;

/** Stripe segment widths use three decimals, breakdown bars two, as in reference.html. */
export const STRIPE_WIDTH_DECIMALS = 3;
export const BAR_WIDTH_DECIMALS = 2;

/**
 * Format a four-decimal share as a percentage with one decimal, rounding half up on the
 * magnitude: 0.2569 → "25.7%", 0.0225 → "2.3%". Integer steps avoid float rounding surprises.
 */
export function formatShare(share: number): string {
  const basisPoints = Math.round(Math.abs(share) * SHARE_SCALE);
  const tenthsOfPercent = Math.round(basisPoints / SHARE_TO_TENTHS_OF_PERCENT);
  const sign = share < 0 && tenthsOfPercent > 0 ? MINUS_SIGN : '';
  return `${sign}${(tenthsOfPercent / SHARE_TO_TENTHS_OF_PERCENT).toFixed(PERCENT_DECIMALS)}%`;
}

/**
 * A CSS width such as "25.692%" for `part` out of `whole`, clamped to 0–100. Used for the
 * card stripe and the breakdown bars, which are display ratios rather than money.
 */
export function formatWidth(part: number, whole: number, decimals: number): string {
  const scale = 10 ** decimals;
  const ratio = whole > 0 ? Math.round((Math.max(part, 0) * PERCENT * scale) / whole) / scale : 0;
  return `${Math.min(ratio, PERCENT).toFixed(decimals)}%`;
}
