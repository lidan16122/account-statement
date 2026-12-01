import { CategorySource, type CategoryId } from '../enums/category-id.js';
import { FALLBACK_CATEGORY_ID } from './category-catalog.js';
import { EmptyCategoryOverrides, type CategoryOverrides } from './category-overrides.js';
import { KeywordMatcher, parseKeywordRuleSet } from './keyword-rules.js';
import { toMerchantKey } from './merchant-key.js';
import seedRules from './rules.json' with { type: 'json' };

/** The category chosen for one merchant, and which layer chose it. */
export interface CategoryAssignment {
  readonly categoryId: CategoryId;
  readonly categorySource: CategorySource;
  readonly merchantKey: string;
}

/** Categorizes merchants in layers: exact overrides, then keyword rules, then the misc fallback. */
export class Categorizer {
  constructor(
    private readonly keywords: KeywordMatcher,
    private readonly overrides: CategoryOverrides,
  ) {}

  /** Pick the category for a merchant name as it appears on the statement. */
  categorize(merchant: string): CategoryAssignment {
    const merchantKey = toMerchantKey(merchant);
    const overridden = this.overrides.findCategory(merchantKey);
    if (overridden !== undefined) {
      return { categoryId: overridden, categorySource: CategorySource.Override, merchantKey };
    }
    const ruled = this.keywords.findCategory(merchantKey);
    if (ruled !== undefined) {
      return { categoryId: ruled, categorySource: CategorySource.Rule, merchantKey };
    }
    return { categoryId: FALLBACK_CATEGORY_ID, categorySource: CategorySource.Fallback, merchantKey };
  }
}

/** A categorizer with the seed rules from rules.json and the given overrides (none by default). */
export function createSeedCategorizer(overrides: CategoryOverrides = new EmptyCategoryOverrides()): Categorizer {
  return new Categorizer(new KeywordMatcher(parseKeywordRuleSet(seedRules)), overrides);
}
