import type { CategoryId } from '../enums/category-id.js';
import { isCategoryId } from './category-catalog.js';
import { toMerchantKey } from './merchant-key.js';

/**
 * Exact merchantKey → category corrections, checked before any rule. They cover merchants no
 * general rule can know (private people, small local shops). Overrides are loaded into memory
 * before categorizing, so this stays synchronous; a later version can load them from storage.
 */
export interface CategoryOverrides {
  findCategory(merchantKey: string): CategoryId | undefined;
}

/** No overrides. */
export class EmptyCategoryOverrides implements CategoryOverrides {
  findCategory(): CategoryId | undefined {
    return undefined;
  }
}

/** Overrides backed by an in-memory map keyed by merchantKey. */
export class MapCategoryOverrides implements CategoryOverrides {
  constructor(private readonly overrides: ReadonlyMap<string, CategoryId>) {}

  /** How many merchants have an override; safe to log, unlike the merchants themselves. */
  get size(): number {
    return this.overrides.size;
  }

  findCategory(merchantKey: string): CategoryId | undefined {
    return this.overrides.get(merchantKey);
  }
}

/**
 * Read an overrides file: `{ "version": 1, "overrides": { "<merchant name>": "<category id>" } }`.
 * Names are normalized with toMerchantKey, so they can be copied straight from a statement.
 * Throws on an unknown category, an empty name, or two spellings of one merchant that disagree,
 * because a broken overrides file is a configuration error. Messages never quote merchant names.
 */
export function parseCategoryOverrides(json: unknown): MapCategoryOverrides {
  const overrides = (json as { overrides?: unknown } | null)?.overrides;
  if (typeof overrides !== 'object' || overrides === null || Array.isArray(overrides)) {
    throw new Error('overrides file has no "overrides" object');
  }
  const byMerchantKey = new Map<string, CategoryId>();
  for (const [index, [merchant, categoryId]] of Object.entries(overrides).entries()) {
    addOverride(byMerchantKey, toMerchantKey(merchant), categoryId, index + 1);
  }
  return new MapCategoryOverrides(byMerchantKey);
}

function addOverride(byMerchantKey: Map<string, CategoryId>, merchantKey: string, categoryId: unknown, entryNumber: number): void {
  if (merchantKey === '') {
    throw new Error(`overrides entry ${entryNumber} has an empty merchant name`);
  }
  if (typeof categoryId !== 'string' || !isCategoryId(categoryId)) {
    throw new Error(`overrides entry ${entryNumber} has an unknown category`);
  }
  const existing = byMerchantKey.get(merchantKey);
  if (existing !== undefined && existing !== categoryId) {
    throw new Error(`overrides entry ${entryNumber} repeats an earlier merchant with a different category`);
  }
  byMerchantKey.set(merchantKey, categoryId);
}
