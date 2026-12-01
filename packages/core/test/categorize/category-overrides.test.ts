import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createSeedCategorizer } from '../../src/categorize/categorizer.js';
import { parseCategoryOverrides } from '../../src/categorize/category-overrides.js';
import { toMerchantKey } from '../../src/categorize/merchant-key.js';

const EXAMPLE_FILE = new URL('../../../../samples/category-overrides.example.json', import.meta.url);

describe('parseCategoryOverrides', () => {
  it('keys overrides by the normalized merchant name, so statement spellings work as written', () => {
    const overrides = parseCategoryOverrides({ version: 1, overrides: { '  מסעדת   הדוגמה בע"מ ': 'dining' } });
    expect(overrides.size).toBe(1);
    expect(overrides.findCategory(toMerchantKey('מסעדת הדוגמה'))).toBe('dining');
  });

  it('lets an override beat a rule and categorize a merchant no rule knows', () => {
    const categorizer = createSeedCategorizer(
      parseCategoryOverrides({ overrides: { 'קפה הדוגמה': 'books', 'סטודיו נועה': 'leisure' } }),
    );
    expect(categorizer.categorize('קפה הדוגמה')).toMatchObject({ categoryId: 'books', categorySource: 'override' });
    expect(categorizer.categorize('סטודיו נועה')).toMatchObject({ categoryId: 'leisure', categorySource: 'override' });
    expect(categorizer.categorize('קפה אחר')).toMatchObject({ categoryId: 'dining', categorySource: 'rule' });
  });

  it('accepts two spellings of one merchant when they agree', () => {
    expect(parseCategoryOverrides({ overrides: { 'חנות א': 'misc', 'חנות  א': 'misc' } }).size).toBe(1);
  });

  it.each([
    ['no overrides object', {}],
    ['an overrides array', { overrides: [] }],
    ['an unknown category', { overrides: { 'חנות א': 'food' } }],
    ['an empty merchant name', { overrides: { '  ': 'misc' } }],
    ['two spellings that disagree', { overrides: { 'חנות א': 'misc', 'חנות  א': 'dining' } }],
  ])('rejects %s', (_case, json) => {
    expect(() => parseCategoryOverrides(json)).toThrow();
  });

  it('never quotes a merchant name in its error messages', () => {
    expect(() => parseCategoryOverrides({ overrides: { 'שם פרטי לדוגמה': 'food' } })).toThrow(/^(?!.*שם פרטי)/);
  });

  it('parses the committed example file', () => {
    const overrides = parseCategoryOverrides(JSON.parse(readFileSync(EXAMPLE_FILE, 'utf8')));
    expect(overrides.size).toBeGreaterThan(0);
  });
});
