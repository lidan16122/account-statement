import { describe, expect, it } from 'vitest';
import { cleanText, normalizeQuotes, stripBidiControls, toComparableText } from '../../src/text/normalize-text.js';

describe('text normalization', () => {
  it('strips every bidi control the exports use', () => {
    const controls = '‎‏‪‫‬‭‮⁦⁧⁨⁩';
    expect(stripBidiControls(`${controls}זהב${controls}`)).toBe('זהב');
  });

  it('trims and collapses whitespace, newlines and NBSP', () => {
    expect(cleanText('  קפה   ארומה\n תל  אביב  ')).toBe('קפה ארומה תל אביב');
  });

  it('normalizes gershayim, geresh and typographic quotes for matching', () => {
    expect(normalizeQuotes('סה״כ חו”ל ג׳נטלמן')).toBe(`סה"כ חו"ל ג'נטלמן`);
    expect(toComparableText('‫*סה״כ‬ ')).toBe('*סה"כ');
  });
});
