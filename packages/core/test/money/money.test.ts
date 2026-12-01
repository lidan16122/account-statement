import { describe, expect, it } from 'vitest';
import { ErrorCode } from '../../src/enums/error-code.js';
import { parseCurrencyText, toCurrencyCode } from '../../src/money/currency-text.js';
import { parseAmountText, sumMinorUnits, toMinorUnits } from '../../src/money/minor-units.js';
import { expectStatementError } from '../helpers/fixtures.js';

describe('toMinorUnits', () => {
  it('converts spreadsheet numbers to integer agorot', () => {
    expect(toMinorUnits(38.5)).toBe(3850);
    expect(toMinorUnits(613.34)).toBe(61334);
    expect(toMinorUnits(-129.9)).toBe(-12990);
    expect(toMinorUnits(0.1 + 0.2)).toBe(30);
    expect(toMinorUnits(-0)).toBe(0);
  });

  it('rejects numbers with more than two decimals', () => {
    expectStatementError(() => toMinorUnits(12.345), ErrorCode.UnknownFormat);
    expectStatementError(() => toMinorUnits(Number.NaN), ErrorCode.UnknownFormat);
  });
});

describe('parseAmountText', () => {
  it('parses amounts written as text without a float', () => {
    expect(parseAmountText('3,969.03')).toBe(396_903);
    expect(parseAmountText('20,000')).toBe(2_000_000);
    expect(parseAmountText('-12.5')).toBe(-1250);
    expect(parseAmountText('0.07')).toBe(7);
  });

  it('returns undefined for text that is not a plain amount', () => {
    expect(parseAmountText('1,23')).toBeUndefined();
    expect(parseAmountText('12.345')).toBeUndefined();
    expect(parseAmountText('abc')).toBeUndefined();
  });
});

describe('sumMinorUnits', () => {
  it('sums integers and refuses floats', () => {
    expect(sumMinorUnits([3850, -12990, 0])).toBe(-9140);
    expect(() => sumMinorUnits([1.5])).toThrow(TypeError);
  });
});

describe('currency text', () => {
  it('maps symbols to ISO codes and passes ISO codes through', () => {
    expect(toCurrencyCode('₪')).toBe('ILS');
    expect(toCurrencyCode('$')).toBe('USD');
    expect(toCurrencyCode('€')).toBe('EUR');
    expect(toCurrencyCode('£')).toBe('GBP');
    expect(toCurrencyCode('JPY')).toBe('JPY');
    expect(toCurrencyCode('¥')).toBeUndefined();
  });

  it('parses header-style amounts with a symbol', () => {
    expect(parseCurrencyText('₪ 3,969.03')).toEqual({ currency: 'ILS', amount: 396_903 });
    expect(parseCurrencyText('₪20.00')).toEqual({ currency: 'ILS', amount: 2000 });
    expect(parseCurrencyText('$ 9')).toEqual({ currency: 'USD', amount: 900 });
    expect(parseCurrencyText('3,969.03')).toBeUndefined();
  });
});
