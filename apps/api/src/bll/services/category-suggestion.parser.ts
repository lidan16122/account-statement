import { UNKNOWN_CATEGORY_SUGGESTION, type CategorySuggestion } from '@statement/core';
import { LlmFailureReason, LlmRequestError } from '../external/llm-request.error.js';
import { ALLOWED_REPLY_CATEGORIES, toMerchantId, type CategoryReply } from './category-prompt.js';

/**
 * Turn the model's reply into a suggestion for every merchant of the batch. An entry with an
 * unknown number or category, a merchant the reply skips, or two entries that disagree about
 * one merchant all become "unknown". A reply that is not a CategoryReply at all throws.
 */
export function parseCategorySuggestions(reply: unknown, merchants: readonly string[]): Map<string, CategorySuggestion> {
  const entries = readEntries(reply);
  const byMerchantId = new Map<number, CategorySuggestion>();
  for (const entry of entries) {
    addEntry(byMerchantId, entry, merchants.length);
  }
  return new Map(merchants.map((merchant, index) => [merchant, byMerchantId.get(toMerchantId(index)) ?? UNKNOWN_CATEGORY_SUGGESTION]));
}

function readEntries(reply: unknown): readonly unknown[] {
  const categories = ((reply ?? {}) as Partial<Record<keyof CategoryReply, unknown>>).categories;
  if (!Array.isArray(categories)) {
    throw new LlmRequestError(LlmFailureReason.InvalidResponse);
  }
  return categories as unknown[];
}

function addEntry(byMerchantId: Map<number, CategorySuggestion>, entry: unknown, merchantCount: number): void {
  const { id, category } = (entry ?? {}) as { id?: unknown; category?: unknown };
  if (!isMerchantId(id, merchantCount) || !isAllowedCategory(category)) {
    return;
  }
  const previous = byMerchantId.get(id);
  byMerchantId.set(id, previous === undefined || previous === category ? category : UNKNOWN_CATEGORY_SUGGESTION);
}

function isMerchantId(value: unknown, merchantCount: number): value is number {
  return Number.isInteger(value) && (value as number) >= toMerchantId(0) && (value as number) <= toMerchantId(merchantCount - 1);
}

function isAllowedCategory(value: unknown): value is CategorySuggestion {
  return typeof value === 'string' && ALLOWED_REPLY_CATEGORIES.includes(value);
}
