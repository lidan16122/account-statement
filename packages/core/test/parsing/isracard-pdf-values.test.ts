import { describe, expect, it } from 'vitest';
import { TransactionFlag } from '../../src/enums/transaction-flag.js';
import { parsePdfDetails } from '../../src/parsing/isracard-pdf/pdf-details-parser.js';
import { findLeadingDate, parsePdfAmount, parsePdfCurrencyAmount } from '../../src/parsing/isracard-pdf/pdf-values.js';

describe('parsePdfAmount', () => {
  it.each([
    ['1,468.00', 146_800],
    ['0.89', 89],
    ['-50.00', -5000],
    ['50.00-', -5000],
    ['0.00-', 0],
  ])('reads %s as %i agorot', (text, agorot) => {
    expect(parsePdfAmount(text)).toBe(agorot);
  });

  it.each(['-50.00-', '50', '12.5', 'abc', ''])('rejects %j', (text) => {
    expect(parsePdfAmount(text)).toBeUndefined();
  });
});

describe('parsePdfCurrencyAmount', () => {
  it.each([
    ['$ 12.58', { currency: 'USD', amount: 1258 }],
    ['$12.58', { currency: 'USD', amount: 1258 }],
    ['39.90 ₪', { currency: 'ILS', amount: 3990 }],
    ['€ -20.00', { currency: 'EUR', amount: -2000 }],
  ])('reads %j', (text, expected) => {
    expect(parsePdfCurrencyAmount(text)).toEqual(expected);
  });

  it.each(['12.58', '$ 1.00 ₪', '$ abc'])('rejects %j', (text) => {
    expect(parsePdfCurrencyAmount(text)).toBeUndefined();
  });
});

describe('findLeadingDate', () => {
  it('reads the date a cell starts with, past the transaction-type letter', () => {
    expect(findLeadingDate('05/10/26 א')).toBe('2026-10-05');
    expect(findLeadingDate('31/12/26')).toBe('2026-12-31');
  });

  it('finds no date in a fee line or a date that is only part of a word', () => {
    expect(findLeadingDate('**פ.עמלה: עמלת המרה')).toBeUndefined();
    expect(findLeadingDate('05/10/2026')).toBeUndefined();
  });
});

describe('parsePdfDetails', () => {
  it('reads a club discount and its amount', () => {
    expect(parsePdfDetails('הנחה 11.24 ₪ מועדון', 'תש.נייד')).toEqual({ flags: [TransactionFlag.Discount], discountAmount: 1124, rawDetails: [] });
  });

  it('reads an installment', () => {
    expect(parsePdfDetails('תשלום 2 מתוך 6', '')).toEqual({ flags: [], installment: { number: 2, total: 6 }, rawDetails: [] });
  });

  it('flags a standing order by its card presence', () => {
    expect(parsePdfDetails('', 'ה.קבע')).toEqual({ flags: [TransactionFlag.StandingOrder], rawDetails: [] });
  });

  it('keeps any other text raw, never as a field', () => {
    expect(parsePdfDetails('ל: דנה לוי', 'לא הוצג')).toEqual({ flags: [], rawDetails: ['ל: דנה לוי'] });
  });
});
