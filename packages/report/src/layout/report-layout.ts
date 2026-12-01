import { sumMinorUnits, type ReportCategory } from '@statement/core';
import { BAR_WIDTH_DECIMALS, formatWidth, STRIPE_WIDTH_DECIMALS } from '../format/ratios.js';

/** One colored segment of the card stripe. */
export interface StripeSegment {
  readonly category: ReportCategory;
  readonly width: string;
}

/** One row of the breakdown list. */
export interface BreakdownRow {
  readonly category: ReportCategory;
  readonly isEmpty: boolean;
  readonly barWidth: string;
}

/**
 * Card stripe: one segment per category with a positive total, largest first, each as wide
 * as its share of the positive totals. A category that refunds pushed to zero or below is left out.
 */
export function buildStripeSegments(categories: readonly ReportCategory[]): StripeSegment[] {
  const positive = sortByTotalDescending(categories.filter((category) => category.total > 0));
  const positiveSum = sumMinorUnits(positive.map((category) => category.total));
  return positive.map((category) => ({ category, width: formatWidth(category.total, positiveSum, STRIPE_WIDTH_DECIMALS) }));
}

/**
 * Breakdown: categories with transactions first, by total descending, then empty categories in
 * the fixed order. Bars are relative to the largest total.
 */
export function buildBreakdownRows(categories: readonly ReportCategory[]): BreakdownRow[] {
  const used = sortByTotalDescending(categories.filter(hasTransactions));
  const empty = categories.filter((category) => !hasTransactions(category));
  const largestTotal = Math.max(0, ...used.map((category) => category.total));
  return [
    ...used.map((category) => ({ category, isEmpty: false, barWidth: formatWidth(category.total, largestTotal, BAR_WIDTH_DECIMALS) })),
    ...empty.map((category) => ({ category, isEmpty: true, barWidth: formatWidth(0, largestTotal, BAR_WIDTH_DECIMALS) })),
  ];
}

/** True when the category has at least one charged transaction this month. */
export function hasTransactions(category: ReportCategory): boolean {
  return category.count > 0;
}

function sortByTotalDescending(categories: readonly ReportCategory[]): ReportCategory[] {
  // toSorted is stable, so equal totals keep the fixed category order.
  return categories.toSorted((left, right) => right.total - left.total);
}
