import { collapseWhitespace, normalizeQuotes, stripBidiControls } from '../text/normalize-text.js';

/** Legal-entity suffixes that say nothing about what a merchant sells. */
const LEGAL_SUFFIX = /\s+(?:בע"מ|בעמ|ltd\.?|inc\.?)$/u;

/**
 * Lowercase, bidi-free, quote-normalized, whitespace-collapsed text: the form a merchant name
 * takes before it is compared or sent for categorization.
 */
export function normalizeForMatching(text: string): string {
  return collapseWhitespace(normalizeQuotes(stripBidiControls(text)).toLowerCase());
}

/**
 * The stable key of a merchant: its matching form with legal suffixes such as בע"מ removed.
 * One upload's rows that share a key are categorized once, and only the key is sent to the LLM.
 */
export function toMerchantKey(merchant: string): string {
  let key = normalizeForMatching(merchant);
  for (let stripped = key.replace(LEGAL_SUFFIX, ''); stripped !== key; stripped = key.replace(LEGAL_SUFFIX, '')) {
    key = stripped;
  }
  return key;
}
