import type { CategoryId } from '../enums/category-id.js';

/** The answer for a merchant the suggester cannot place; that merchant goes to the misc fallback for review. */
export const UNKNOWN_CATEGORY_SUGGESTION = 'unknown';

/** One of the twenty category ids, or "unknown". */
export type CategorySuggestion = CategoryId | typeof UNKNOWN_CATEGORY_SUGGESTION;

/**
 * Decides the category of every merchant of one upload, keyed by the merchant keys it receives.
 * Implementations (an LLM) live outside core. It rejects when it cannot answer at all; a merchant it
 * leaves out, or answers with anything but a category id, goes to the misc fallback for review.
 */
export interface CategorySuggester {
  suggest(merchants: readonly string[]): Promise<ReadonlyMap<string, CategorySuggestion>>;
}
