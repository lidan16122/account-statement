import { describe, expect, it } from 'vitest';
import { CATEGORY_CATALOG, isCategoryId } from '../../src/categorize/category-catalog.js';
import { Categorizer } from '../../src/categorize/categorizer.js';
import { toMerchantKey } from '../../src/categorize/merchant-key.js';
import { ErrorCode } from '../../src/enums/error-code.js';
import { FailingSuggester, RecordingSuggester } from '../helpers/fake-suggester.js';
import { expectStatementRejection } from '../helpers/fixtures.js';

function categorizerAnswering(answers: Readonly<Record<string, string>>) {
  const suggester = new RecordingSuggester(answers);
  return { categorizer: new Categorizer(suggester), suggester };
}

describe('the category catalog', () => {
  it('lists the twenty MAX categories in the fixed report order, misc last', () => {
    expect(CATEGORY_CATALOG.map((category) => category.id)).toEqual([
      'travel', 'dining', 'fashion', 'beauty', 'grocery', 'home', 'electronics', 'transport', 'energy', 'leisure',
      'health', 'pets', 'books', 'telecom', 'insurance', 'government', 'transfers', 'cash', 'forex', 'misc',
    ]);
    expect(new Set(CATEGORY_CATALOG.map((category) => category.name)).size).toBe(20);
  });

  it('writes the forex abbreviation with gershayim, like all generated report text', () => {
    expect(CATEGORY_CATALOG.find((category) => category.id === 'forex')?.name).toBe('מט״ח');
  });

  it('knows only its own ids', () => {
    expect(isCategoryId('energy')).toBe(true);
    expect(isCategoryId('unknown')).toBe(false);
    expect(isCategoryId('Energy')).toBe(false);
  });
});

describe('Categorizer.categorizeAll', () => {
  it('sends every distinct merchant key in one batch, without empty names', async () => {
    const { categorizer, suggester } = categorizerAnswering({});
    await categorizer.categorizeAll(['קפה ארומה', 'גלריה טסט בע"מ', '  גלריה   טסט ', 'TEST STUDIO NORTH', '   ']);
    expect(suggester.batches).toEqual([['קפה ארומה', 'גלריה טסט', 'test studio north']]);
  });

  it('does not call the suggester when there are no merchants or only empty names', async () => {
    const { categorizer, suggester } = categorizerAnswering({});
    await categorizer.categorizeAll([]);
    const assignments = await categorizer.categorizeAll(['   ']);
    expect(suggester.batches).toEqual([]);
    expect(assignments.get('')).toEqual({ categoryId: 'misc', categorySource: 'fallback', merchantKey: '' });
  });

  it('keeps a valid answer with source "llm"', async () => {
    const { categorizer } = categorizerAnswering({ 'גלריה טסט': 'leisure' });
    const assignments = await categorizer.categorizeAll(['גלריה טסט']);
    expect(assignments.get('גלריה טסט')).toEqual({ categoryId: 'leisure', categorySource: 'llm', merchantKey: 'גלריה טסט' });
  });

  it('accepts misc as a real answer, while "unknown" goes to the fallback for review', async () => {
    const { categorizer } = categorizerAnswering({ 'גלריה טסט': 'misc', 'test studio north': 'unknown' });
    const assignments = await categorizer.categorizeAll(['גלריה טסט', 'TEST STUDIO NORTH']);
    expect(assignments.get('גלריה טסט')).toMatchObject({ categoryId: 'misc', categorySource: 'llm' });
    expect(assignments.get('TEST STUDIO NORTH')).toMatchObject({ categoryId: 'misc', categorySource: 'fallback' });
  });

  it('sends invalid and missing answers to the fallback and ignores answers it did not ask for', async () => {
    const { categorizer } = categorizerAnswering({ 'גלריה טסט': 'food', 'תבלינים טסט': '', 'not asked': 'dining' });
    const assignments = await categorizer.categorizeAll(['גלריה טסט', 'תבלינים טסט', 'TEST STUDIO NORTH']);
    for (const merchant of ['גלריה טסט', 'תבלינים טסט', 'TEST STUDIO NORTH']) {
      expect(assignments.get(merchant)).toMatchObject({ categoryId: 'misc', categorySource: 'fallback' });
    }
    expect(() => assignments.get('not asked')).toThrow('merchant was not part of the categorized batch');
  });

  it('rejects with CATEGORIZATION_UNAVAILABLE when the suggester fails, without its message', async () => {
    const suggester = new FailingSuggester();
    const categorizer = new Categorizer(suggester);
    await expectStatementRejection(() => categorizer.categorizeAll(['גלריה טסט']), ErrorCode.CategorizationUnavailable);
    await expect(categorizer.categorizeAll(['גלריה טסט'])).rejects.toThrow('the category suggester could not answer');
    expect(suggester.calls).toBe(2);
  });

  it('looks up assignments by the merchant name as the statement writes it', async () => {
    const { categorizer } = categorizerAnswering({ 'קפה ארומה': 'dining' });
    const assignments = await categorizer.categorizeAll(['קפה ארומה בע"מ']);
    expect(assignments.get('  קפה  ארומה ')).toMatchObject({ categoryId: 'dining' });
    expect(() => assignments.get('גלריה טסט')).toThrow('merchant was not part of the categorized batch');
  });
});

describe('merchant keys', () => {
  it('lowercases, strips bidi marks, collapses whitespace and drops legal suffixes', () => {
    expect(toMerchantKey('‏Super  Store LTD.')).toBe('super store');
    expect(toMerchantKey('פז חברת נפט בע״מ')).toBe('פז חברת נפט');
    expect(toMerchantKey('אחים בעמ בע"מ')).toBe('אחים');
  });
});
