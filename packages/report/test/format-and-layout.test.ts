import type { ReportCategory } from '@statement/core';
import { describe, expect, it } from 'vitest';
import { formatTransactionCount } from '../src/copy/he.js';
import { formatDayMonth, formatFullDate } from '../src/format/dates.js';
import { formatMoney } from '../src/format/money.js';
import { formatShare, formatWidth } from '../src/format/ratios.js';
import { buildBreakdownRows, buildStripeSegments } from '../src/layout/report-layout.js';

describe('formatMoney', () => {
  it('formats integer agorot with symbol, thousands separator and two decimals', () => {
    expect(formatMoney(388_356, 'ILS')).toBe('₪3,883.56');
    expect(formatMoney(1_500_000, 'ILS')).toBe('₪15,000.00');
    expect(formatMoney(0, 'ILS')).toBe('₪0.00');
    expect(formatMoney(7, 'ILS')).toBe('₪0.07');
  });

  it('puts U+2212 before the symbol for negative amounts', () => {
    expect(formatMoney(-12_990, 'ILS')).toBe('−₪129.90');
  });

  it('uses symbols for known currencies and the ISO code otherwise', () => {
    expect(formatMoney(900, 'USD')).toBe('$9.00');
    expect(formatMoney(1250, 'EUR')).toBe('€12.50');
    expect(formatMoney(1250, 'GBP')).toBe('£12.50');
    expect(formatMoney(123_456, 'JPY')).toBe('JPY 1,234.56');
  });

  it('refuses floats', () => {
    expect(() => formatMoney(12.5, 'ILS')).toThrow(TypeError);
  });
});

describe('ratios', () => {
  it('formats four-decimal shares with one decimal, half up', () => {
    expect(formatShare(0.2569)).toBe('25.7%');
    expect(formatShare(0.1665)).toBe('16.7%');
    expect(formatShare(0.1105)).toBe('11.1%');
    expect(formatShare(0.0225)).toBe('2.3%');
    expect(formatShare(0)).toBe('0.0%');
    expect(formatShare(-0.0335)).toBe('−3.4%');
  });

  it('formats widths as clamped CSS percentages', () => {
    expect(formatWidth(99_776, 388_356, 3)).toBe('25.692%');
    expect(formatWidth(64_655, 99_776, 2)).toBe('64.80%');
    expect(formatWidth(-5, 100, 2)).toBe('0.00%');
    expect(formatWidth(5, 0, 2)).toBe('0.00%');
  });
});

describe('dates and counts', () => {
  it('formats ISO dates for rows and for the lede', () => {
    expect(formatDayMonth('2026-10-05')).toBe('05.10');
    expect(formatFullDate('2026-11-02')).toBe('02.11.2026');
  });

  it('says "one transaction" in words', () => {
    expect(formatTransactionCount(1)).toBe('עסקה אחת');
    expect(formatTransactionCount(22)).toBe('22 עסקאות');
  });
});

function category(id: ReportCategory['id'], total: number, count: number): ReportCategory {
  return { id, name: id, total, share: 0, count, transactions: [] };
}

describe('layout', () => {
  const categories = [category('travel', 300, 1), category('dining', 500, 2), category('fashion', -100, 1), category('books', 0, 0), category('misc', 500, 1)];

  it('builds stripe segments for positive totals only, largest first, ties in fixed order', () => {
    expect(buildStripeSegments(categories).map((segment) => [segment.category.id, segment.width])).toEqual([
      ['dining', '38.462%'],
      ['misc', '38.462%'],
      ['travel', '23.077%'],
    ]);
  });

  it('lists used categories by total, then empty ones, with bars relative to the largest', () => {
    expect(buildBreakdownRows(categories).map((row) => [row.category.id, row.isEmpty, row.barWidth])).toEqual([
      ['dining', false, '100.00%'],
      ['misc', false, '100.00%'],
      ['travel', false, '60.00%'],
      ['fashion', false, '0.00%'],
      ['books', true, '0.00%'],
    ]);
  });
});
