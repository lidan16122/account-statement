/** Invisible bidi controls that RTL exports sprinkle into text cells. */
const BIDI_CONTROLS = /[‎‏‪-‮⁦-⁩]/g;
const WHITESPACE_RUN = /\s+/g;
const DOUBLE_QUOTE_VARIANTS = /[״“”„]/g;
const SINGLE_QUOTE_VARIANTS = /[׳‘’]/g;
const ASCII_DOUBLE_QUOTE = '"';
const ASCII_SINGLE_QUOTE = "'";
const SPACE = ' ';

/** Remove invisible bidi control characters. */
export function stripBidiControls(text: string): string {
  return text.replace(BIDI_CONTROLS, '');
}

/** Trim and collapse every whitespace run (newlines and NBSP included) to one space. */
export function collapseWhitespace(text: string): string {
  return text.replace(WHITESPACE_RUN, SPACE).trim();
}

/**
 * Map Hebrew gershayim/geresh and typographic quotes to ASCII, so `סה״כ` and `סה"כ` match.
 * Used for matching only; displayed text keeps its original characters.
 */
export function normalizeQuotes(text: string): string {
  return text.replace(DOUBLE_QUOTE_VARIANTS, ASCII_DOUBLE_QUOTE).replace(SINGLE_QUOTE_VARIANTS, ASCII_SINGLE_QUOTE);
}

/** Display form of a cell: bidi controls removed, whitespace trimmed and collapsed. */
export function cleanText(text: string): string {
  return collapseWhitespace(stripBidiControls(text));
}

/** Comparison form of a cell: the display form with quotes normalized. */
export function toComparableText(text: string): string {
  return normalizeQuotes(cleanText(text));
}
