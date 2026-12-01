import { describe, expect, it } from 'vitest';
import { Categorizer, createSeedCategorizer } from '../../src/categorize/categorizer.js';
import { MapCategoryOverrides } from '../../src/categorize/category-overrides.js';
import { KeywordMatcher, parseKeywordRuleSet } from '../../src/categorize/keyword-rules.js';
import { toMerchantKey } from '../../src/categorize/merchant-key.js';
import seedRules from '../../src/categorize/rules.json' with { type: 'json' };

const seed = createSeedCategorizer();

describe('seed keyword rules', () => {
  it.each([
    ['אל על נתיבי אויר', 'travel'],
    ['test global yo plan 7', 'travel'],
    ['קפה ארומה דיזנגוף', 'dining'],
    ['WOLT', 'dining'],
    ["בנג׳י בר", 'dining'],
    ['TEST SHEIN MARKET 7', 'fashion'],
    ['ZARA', 'fashion'],
    ['שופרסל דיל', 'grocery'],
    ['רמי לוי שיווק השקמה', 'grocery'],
    ['פז אפליקציה', 'transport'],
    ['רב קו אונליין', 'transport'],
    ['NETFLIX.COM', 'leisure'],
    ['סינמה סיטי', 'leisure'],
    ['סופר-פארם', 'health'],
    ['סופר פארם רמת אביב', 'health'],
    ['צומת ספרים', 'books'],
    ['העברה בBIT', 'misc'],
    ['TEST APPLE.COM PLAN 7', 'misc'],
  ])('puts %s in %s by rule', (merchant, categoryId) => {
    expect(seed.categorize(merchant)).toMatchObject({ categoryId, categorySource: 'rule' });
  });
});

describe('whole-word matching for short keywords', () => {
  it('matches a keyword of three characters or fewer only as a whole word', () => {
    expect(seed.categorize('פז חברת נפט בע"מ').categoryId).toBe('transport');
    expect(seed.categorize('תחנת פז').categoryId).toBe('transport');
    expect(seed.categorize('פזגז שירותים').categorySource).toBe('fallback');
    expect(seed.categorize('TEST TYO 7').categoryId).toBe('dining');
    expect(seed.categorize('TESTTOKYOTYO7').categorySource).toBe('fallback');
  });

  it('matches longer keywords anywhere in the name', () => {
    expect(seed.categorize('TESTSHEINSTORE7').categoryId).toBe('fashion');
  });
});

describe('rule precedence', () => {
  it('lets the longest matching keyword win', () => {
    const matcher = new KeywordMatcher({ dining: ['קפה'], books: ['קפה ספרים'] });
    expect(matcher.findCategory('קפה ספרים העיר')).toBe('books');
  });

  it('breaks a length tie by the fixed category order', () => {
    const matcher = new KeywordMatcher({ misc: ['abcd'], travel: ['bcde'] });
    expect(matcher.findCategory('abcde')).toBe('travel');
  });
});

describe('fallback and overrides', () => {
  it('falls back to misc with source "fallback" when nothing matches', () => {
    expect(seed.categorize('סטודיו נועה')).toEqual({ categoryId: 'misc', categorySource: 'fallback', merchantKey: 'סטודיו נועה' });
  });

  it('checks exact overrides before rules', () => {
    const categorizer = new Categorizer(
      new KeywordMatcher(parseKeywordRuleSet(seedRules)),
      new MapCategoryOverrides(new Map([['קפה ספרים', 'books']])),
    );
    expect(categorizer.categorize('קפה ספרים בע"מ')).toMatchObject({ categoryId: 'books', categorySource: 'override' });
    expect(categorizer.categorize('קפה ארומה')).toMatchObject({ categoryId: 'dining', categorySource: 'rule' });
  });
});

describe('merchant keys', () => {
  it('lowercases, strips bidi marks, collapses whitespace and drops legal suffixes', () => {
    expect(toMerchantKey('‏Super  Store LTD.')).toBe('super store');
    expect(toMerchantKey('פז חברת נפט בע״מ')).toBe('פז חברת נפט');
    expect(toMerchantKey('אחים בעמ בע"מ')).toBe('אחים');
  });
});

describe('rules file validation', () => {
  it('accepts the seed rules', () => {
    expect(parseKeywordRuleSet(seedRules).travel).toContain('אל על');
  });

  it('rejects unknown categories and empty keywords', () => {
    expect(() => parseKeywordRuleSet({ rules: { food: ['x'] } })).toThrow();
    expect(() => parseKeywordRuleSet({ rules: { dining: [''] } })).toThrow();
    expect(() => parseKeywordRuleSet({})).toThrow();
  });
});
