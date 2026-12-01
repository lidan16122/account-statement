import { describe, expect, it } from 'vitest';
import { Categorizer, createSeedCategorizer } from '../../src/categorize/categorizer.js';
import { MapCategoryOverrides } from '../../src/categorize/category-overrides.js';
import { KeywordMatcher, parseKeywordRuleSet } from '../../src/categorize/keyword-rules.js';
import { normalizeForMatching, toMerchantKey } from '../../src/categorize/merchant-key.js';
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

describe('general keywords', () => {
  it.each([
    ['מסעדת הדגים של טסט', 'dining'],
    ['המטבח של סבתא טסט', 'dining'],
    ['TEST CAFE NORTH', 'dining'],
    ['פיצה טסט', 'dining'],
    ['שווארמה הטסט', 'dining'],
    ['TEST SUSHI BAR', 'dining'],
    ['סופרמרקט טסט', 'grocery'],
    ['ירקות ופירות טסט', 'grocery'],
    ['דלק תחנת טסט', 'transport'],
    ['שטיפת רכבים טסט', 'transport'],
    ['חניון טסט מרכז', 'transport'],
    ['TEST NIKE STORE', 'fashion'],
    ['נעלי טסט', 'fashion'],
    ['TEST PLAYSTATION STORE', 'leisure'],
    ['חדר כושר טסט', 'leisure'],
    ['מרפאת שיניים טסט', 'health'],
    ['בית מרקחת טסט', 'health'],
    ['TEST HOTEL CITY', 'travel'],
    ['TEST AIRLINES', 'travel'],
    ['ספרים טסט', 'books'],
    ['TEST PAYPAL', 'misc'],
    ['פרחי טסט', 'misc'],
  ])('puts %s in %s by a general keyword', (merchant, categoryId) => {
    expect(seed.categorize(merchant)).toMatchObject({ categoryId, categorySource: 'rule' });
  });

  it('prefers the longer, more specific keyword', () => {
    expect(seed.categorize('טרמינל איקס טסט').categoryId).toBe('fashion');
    expect(seed.categorize('YES PLANET TEST').categoryId).toBe('leisure');
    expect(seed.categorize('רמי לוי תקשורת טסט').categoryId).toBe('misc');
    expect(seed.categorize('GOOGLE *YOUTUBE TEST').categoryId).toBe('leisure');
  });
});

describe('Hebrew prefixes on short keywords', () => {
  it('matches a short Hebrew keyword after one prefix letter', () => {
    expect(seed.categorize('הדלק של טסט').categoryId).toBe('transport');
    expect(seed.categorize('בשוק טסט').categoryId).toBe('grocery');
  });

  it('still refuses a short keyword inside a longer word', () => {
    expect(seed.categorize('דלקת טסט').categorySource).toBe('fallback');
    expect(seed.categorize('TESTBAR7').categorySource).toBe('fallback');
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

const BRIEF_SEED_KEYWORDS: Readonly<Record<string, readonly string[]>> = {
  travel: ['ביטוח נסיעות', 'global yo', 'היינמן', 'טרמינל', 'אל על'],
  dining: ['תן ביס', 'tyo', 'ביסראבק', 'מקסיקני', "בנג'י בר", 'פרינדס', 'שיפודי', 'wolt', 'קפה', 'ארומה'],
  fashion: ["ג'נטלמן", 'shein', 'zara', 'קסטרו', 'פוקס'],
  grocery: ['שופרסל', 'אושר עד', 'מינימרקט', 'מקס סטוק', 'booom', 'רמי לוי'],
  transport: ['רב קו', 'סונול', 'פז', 'פנגו', 'דור אלון'],
  leisure: ['spotify', 'netflix', 'interpool', 'כרטיסים', 'סינמה'],
  health: ['סופר-פארם', 'סופר פארם'],
  books: ['סטימצקי', 'צומת ספרים'],
  misc: ['העברה בbit', 'סלקום', 'פרטנר', 'דמי כרטיס', 'apple.com'],
};

describe('rules file validation', () => {
  it('accepts the rules file and keeps every seed keyword from the brief', () => {
    const ruleSet = parseKeywordRuleSet(seedRules);
    for (const [categoryId, keywords] of Object.entries(BRIEF_SEED_KEYWORDS)) {
      expect(ruleSet[categoryId as keyof typeof ruleSet]).toEqual(expect.arrayContaining([...keywords]));
    }
  });

  it('never lists the same keyword twice', () => {
    const all = Object.values(parseKeywordRuleSet(seedRules)).flatMap((keywords) => keywords.map(normalizeForMatching));
    const repeated = all.filter((keyword, index) => all.indexOf(keyword) !== index);
    expect(repeated).toEqual([]);
  });

  it('rejects unknown categories and empty keywords', () => {
    expect(() => parseKeywordRuleSet({ rules: { food: ['x'] } })).toThrow();
    expect(() => parseKeywordRuleSet({ rules: { dining: [''] } })).toThrow();
    expect(() => parseKeywordRuleSet({})).toThrow();
  });
});
