import type { CategoryId } from '../enums/category-id.js';

/**
 * Exact merchantKey → category corrections, checked before any rule. v1 has none; a later
 * version loads the user's corrections into a map before categorizing, so this stays sync.
 */
export interface CategoryOverrides {
  findCategory(merchantKey: string): CategoryId | undefined;
}

/** The v1 overrides: none. */
export class EmptyCategoryOverrides implements CategoryOverrides {
  findCategory(): CategoryId | undefined {
    return undefined;
  }
}

/** Overrides backed by an in-memory map keyed by merchantKey. */
export class MapCategoryOverrides implements CategoryOverrides {
  constructor(private readonly overrides: ReadonlyMap<string, CategoryId>) {}

  findCategory(merchantKey: string): CategoryId | undefined {
    return this.overrides.get(merchantKey);
  }
}
