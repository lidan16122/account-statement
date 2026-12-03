import type { CategorySuggester, CategorySuggestion } from '../../src/categorize/category-suggester.js';

/**
 * What a well-behaved LLM would answer for the anonymized fixture's merchant keys. סטודיו נועה
 * stays "unknown", so the fixture keeps one row in the fallback.
 */
export const FIXTURE_CATEGORY_ANSWERS: Readonly<Record<string, string>> = {
  'קפה ארומה דיזנגוף': 'dining',
  'דמי כרטיס': 'misc',
  airalo: 'travel',
  'netflix.com': 'leisure',
  'שופרסל דיל': 'grocery',
  zara: 'fashion',
  'אל על נתיבי אויר': 'travel',
  'סטודיו נועה': 'unknown',
  'פז חברת נפט': 'energy',
  'פרטנר תקשורת': 'telecom',
  'סופר-פארם': 'health',
  'העברה בbit': 'transfers',
  'צומת ספרים': 'books',
  'פזגז שירותים': 'energy',
  'שוק העיר': 'grocery',
};

/** A suggester that answers from a fixed table and records every batch it receives. */
export class RecordingSuggester implements CategorySuggester {
  readonly batches: string[][] = [];

  constructor(private readonly answers: Readonly<Record<string, string>> = FIXTURE_CATEGORY_ANSWERS) {}

  async suggest(merchants: readonly string[]): Promise<ReadonlyMap<string, CategorySuggestion>> {
    this.batches.push([...merchants]);
    // Answers may hold invalid values on purpose, to prove the categorizer checks them.
    return new Map(Object.entries(this.answers)) as ReadonlyMap<string, CategorySuggestion>;
  }
}

/** A suggester whose every call fails, like an LLM that is down or rate limited. */
export class FailingSuggester implements CategorySuggester {
  calls = 0;

  async suggest(): Promise<ReadonlyMap<string, CategorySuggestion>> {
    this.calls += 1;
    throw new Error('suggester unavailable');
  }
}
