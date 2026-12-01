import type { CategoryId } from '../enums/category-id.js';
import { CATEGORY_CATALOG, isCategoryId } from './category-catalog.js';
import { normalizeForMatching } from './merchant-key.js';

/** Keywords per category, as stored in rules.json. */
export type KeywordRuleSet = Readonly<Partial<Record<CategoryId, readonly string[]>>>;

/** Keywords this short must match a whole word, so "פז" does not match "פזגז". */
const WHOLE_WORD_MAX_LENGTH = 3;
/** One-letter Hebrew prefixes (ה, ו, ב, ל, מ, ש, כ) that attach to the next word: "הדלק" is "דלק". */
const HEBREW_PREFIX_LETTERS = 'הובלמשכ';
const STARTS_WITH_HEBREW_LETTER = /^\p{Script=Hebrew}/u;
const REGEX_SPECIAL_CHARACTERS = /[.*+?^${}()|[\]\\]/g;

interface CompiledKeyword {
  readonly categoryId: CategoryId;
  readonly length: number;
  readonly matches: (merchantKey: string) => boolean;
}

/**
 * Matches a merchant key against keyword rules. Keywords longer than three characters match
 * anywhere in the name; shorter ones match whole words only. When several keywords match, the
 * longest wins, and a tie goes to the category that comes first in the fixed order.
 */
export class KeywordMatcher {
  private readonly keywords: readonly CompiledKeyword[];

  constructor(ruleSet: KeywordRuleSet) {
    this.keywords = compileRuleSet(ruleSet);
  }

  /** The category of the best matching keyword, or undefined when none matches. */
  findCategory(merchantKey: string): CategoryId | undefined {
    return this.keywords.find((keyword) => keyword.matches(merchantKey))?.categoryId;
  }
}

/**
 * Validate the raw JSON of a rules file. Throws on unknown categories or empty keywords,
 * because a broken rules file is a deployment error, not a user error.
 */
export function parseKeywordRuleSet(json: unknown): KeywordRuleSet {
  const rules = (json as { rules?: unknown } | null)?.rules;
  if (typeof rules !== 'object' || rules === null) {
    throw new Error('rules file has no "rules" object');
  }
  const ruleSet: Partial<Record<CategoryId, readonly string[]>> = {};
  for (const [categoryId, keywords] of Object.entries(rules)) {
    if (!isCategoryId(categoryId) || !isNonEmptyStringList(keywords)) {
      throw new Error(`rules file has an invalid entry for "${categoryId}"`);
    }
    ruleSet[categoryId] = keywords;
  }
  return ruleSet;
}

function compileRuleSet(ruleSet: KeywordRuleSet): CompiledKeyword[] {
  const compiled = CATEGORY_CATALOG.flatMap(({ id }) => (ruleSet[id] ?? []).map((keyword) => compileKeyword(id, keyword)));
  // Array.prototype.sort is stable, so equal lengths keep the fixed category order.
  return compiled.sort((left, right) => right.length - left.length);
}

function compileKeyword(categoryId: CategoryId, rawKeyword: string): CompiledKeyword {
  const keyword = normalizeForMatching(rawKeyword);
  if (keyword.length > WHOLE_WORD_MAX_LENGTH) {
    return { categoryId, length: keyword.length, matches: (merchantKey) => merchantKey.includes(keyword) };
  }
  return { categoryId, length: keyword.length, matches: buildWholeWordMatcher(keyword) };
}

/**
 * A whole-word test for a short keyword. A Hebrew keyword may carry one prefix letter, since
 * Hebrew writes "the", "and", "in" and so on as a letter glued to the word.
 */
function buildWholeWordMatcher(keyword: string): (merchantKey: string) => boolean {
  const prefix = STARTS_WITH_HEBREW_LETTER.test(keyword) ? `[${HEBREW_PREFIX_LETTERS}]?` : '';
  const wholeWord = new RegExp(`(?<![\\p{L}\\p{N}])${prefix}${escapeRegExp(keyword)}(?![\\p{L}\\p{N}])`, 'u');
  return (merchantKey) => wholeWord.test(merchantKey);
}

function escapeRegExp(text: string): string {
  return text.replace(REGEX_SPECIAL_CHARACTERS, '\\$&');
}

function isNonEmptyStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string' && item.trim() !== '');
}
