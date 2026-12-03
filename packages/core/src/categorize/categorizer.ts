import { CategorySource, type CategoryId } from '../enums/category-id.js';
import { CategorizationUnavailableError } from '../errors/statement-error.js';
import { CategoryAssignments, type CategoryAssignment } from './category-assignments.js';
import { FALLBACK_CATEGORY_ID, isCategoryId } from './category-catalog.js';
import type { CategorySuggester, CategorySuggestion } from './category-suggester.js';
import { toMerchantKey } from './merchant-key.js';

const NO_SUGGESTIONS: ReadonlyMap<string, CategorySuggestion> = new Map();

/**
 * Categorizes one upload's merchants with the suggester (an LLM), which receives every distinct
 * merchant key in one call. A valid category id becomes an "llm" assignment; "unknown", a missing
 * or invalid answer, or an empty name goes to the misc fallback for review. When the suggester
 * cannot answer, no report can be built, so the failure becomes a CategorizationUnavailableError.
 */
export class Categorizer {
  constructor(private readonly suggester: CategorySuggester) {}

  async categorizeAll(merchants: readonly string[]): Promise<CategoryAssignments> {
    const merchantKeys = [...new Set(merchants.map(toMerchantKey))];
    const suggestions = await this.suggest(merchantKeys.filter(isNamed));
    return new CategoryAssignments(new Map(merchantKeys.map((merchantKey) => [merchantKey, toAssignment(merchantKey, suggestions.get(merchantKey))])));
  }

  /** The suggester's answers, or none without a call when no merchant has a name. */
  private async suggest(merchantKeys: readonly string[]): Promise<ReadonlyMap<string, CategorySuggestion>> {
    if (merchantKeys.length === 0) {
      return NO_SUGGESTIONS;
    }
    try {
      return await this.suggester.suggest(merchantKeys);
    } catch {
      // The suggester logs its own reason; the message stays free of statement data.
      throw new CategorizationUnavailableError('the category suggester could not answer');
    }
  }
}

/** An empty name tells the suggester nothing, so it is never sent. */
function isNamed(merchantKey: string): boolean {
  return merchantKey !== '';
}

function toAssignment(merchantKey: string, suggestion: unknown): CategoryAssignment {
  const categoryId = toCategoryId(suggestion);
  return categoryId === undefined
    ? { categoryId: FALLBACK_CATEGORY_ID, categorySource: CategorySource.Fallback, merchantKey }
    : { categoryId, categorySource: CategorySource.Llm, merchantKey };
}

/** The suggestion as a category id, or undefined for "unknown", a missing answer or anything invalid. */
function toCategoryId(suggestion: unknown): CategoryId | undefined {
  return typeof suggestion === 'string' && isCategoryId(suggestion) ? suggestion : undefined;
}
