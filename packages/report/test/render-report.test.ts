import { ErrorCode, StatementError, type ReportModel } from '@statement/core';
import { describe, expect, it } from 'vitest';
import { renderReportHtml } from '../src/render-report.js';
import { loadReferenceHtml, loadSampleModel, normalizedMain } from './helpers/skill-assets.js';

const sample = loadSampleModel();
const html = renderReportHtml(sample);

function withStatement(changes: Partial<ReportModel['statement']>): ReportModel {
  return { ...sample, statement: { ...sample.statement, ...changes } };
}

describe('renderReportHtml with the skill sample', () => {
  it('matches the committed snapshot file', async () => {
    await expect(html).toMatchFileSnapshot('./__snapshots__/sample-report.html');
  });

  it('produces the same <main> markup as reference.html', () => {
    expect(normalizedMain(html)).toBe(normalizedMain(loadReferenceHtml()));
  });

  it('is an RTL Hebrew document with the title and the stylesheet inlined', () => {
    expect(html.startsWith('<!doctype html><html lang="he" dir="rtl">')).toBe(true);
    expect(html).toContain('<title>פירוט עסקאות, נובמבר 2026</title>');
    expect(html).toContain('<style>');
    expect(html).toContain('--cat-travel: #2E8FD6;');
  });

  it('lists only the categories with transactions in the breakdown, and names the empty ones once', () => {
    const breakdown = /<ol class="breakdown"[\s\S]*?<\/ol>/.exec(html)?.[0] ?? '';
    const used = sample.categories.filter((category) => category.count > 0);
    expect(breakdown.match(/<li /g)).toHaveLength(used.length);
    expect(breakdown).not.toContain('class="empty"');
    const emptyNames = sample.categories.filter((category) => category.count === 0).map((category) => category.name);
    expect(html).toContain(`<p class="empty-note">ללא עסקאות החודש: ${emptyNames.join(', ')}.</p>`);
  });

  it('has no external references, scripts or links', () => {
    expect(html).not.toMatch(/https?:\/\//i);
    expect(html).not.toMatch(/url\((?!["']?data:)/i);
    expect(html).not.toMatch(/<script|<link|<img|<iframe/i);
    expect(html.match(/url\("data:font\/woff2;base64,/g)).toHaveLength(6);
  });
});

describe('renderReportHtml safety rules', () => {
  it('refuses a model whose totals are not verified', () => {
    const unverified: ReportModel = { ...sample, totals: { ...sample.totals, verified: false } };
    let caught: unknown;
    try {
      renderReportHtml(unverified);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(StatementError);
    expect((caught as StatementError).code).toBe(ErrorCode.TotalsMismatch);
  });

  it('HTML-encodes every string that comes from the statement', () => {
    const hostile = '<img src=x onerror=alert(1)>';
    const [first, ...rest] = sample.categories;
    if (!first?.transactions[0]) {
      throw new Error('sample has no first transaction');
    }
    const poisoned: ReportModel = {
      ...withStatement({ holder: hostile, cardName: hostile }),
      categories: [{ ...first, transactions: [{ ...first.transactions[0], merchant: hostile }, ...first.transactions.slice(1)] }, ...rest],
    };
    const output = renderReportHtml(poisoned);
    expect(output).not.toContain(hostile);
    expect(output.match(/&lt;img src=x onerror=alert\(1\)&gt;/g)).toHaveLength(3);
  });
});

describe('renderReportHtml variants', () => {
  it('omits the scope sentence when the credit-limit scope is missing', () => {
    const { creditLimitScope: _scope, ...statement } = sample.statement;
    const output = renderReportHtml({ ...sample, statement });
    expect(output).toContain('נותרו לניצול <bdi class="num">₪9,214.85</bdi>.</p>');
    expect(output).not.toContain('המסגרת משותפת');
  });

  it('omits the credit line when the file states no limit', () => {
    const { creditLimit: _limit, creditRemaining: _remaining, ...statement } = sample.statement;
    expect(renderReportHtml({ ...sample, statement })).not.toContain('מסגרת האשראי');
  });

  it('drops "not final" from the lede when the charge is final', () => {
    expect(renderReportHtml(withStatement({ isFinal: true }))).toContain('<p class="lede">22 עסקאות לחיוב ב-02.11.2026.</p>');
  });

  it('renders an empty month with the card, no breakdown and no groups', () => {
    const empty: ReportModel = {
      ...sample,
      totals: { ...sample.totals, charged: 0, transactionCount: 0, sourceTotal: 0 },
      categories: sample.categories.map((category) => ({ ...category, total: 0, share: 0, count: 0, transactions: [] })),
      pending: { total: 0, transactions: [] },
    };
    const output = renderReportHtml(empty);
    expect(output).toContain('<p class="empty-month">לא היו עסקאות לחיוב החודש.</p>');
    expect(output).toContain('<span class="total"><bdi class="num">₪0.00</bdi></span>');
    expect(output).toContain('<div class="stripe" aria-hidden="true"></div>');
    expect(output).not.toContain('class="breakdown"');
    expect(output).not.toContain('class="group"');
    expect(output).not.toContain('class="pending"');
  });
});
