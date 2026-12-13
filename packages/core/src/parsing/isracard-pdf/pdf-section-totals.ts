import { TotalsMismatchError } from '../../errors/statement-error.js';
import { sumMinorUnits } from '../../money/minor-units.js';
import type { DomesticSectionTotals } from './domestic-section.js';
import type { PdfSectionTotals } from './pdf-section-reader.js';

/**
 * Check that a section's rows add up to its own total line. The notice states no month total,
 * so each section is checked on its own before the two are added up into one.
 */
export function assertSectionAddsUp(section: PdfSectionTotals, sectionName: string): void {
  const rowsTotal = sumMinorUnits(section.transactions.map((transaction) => transaction.chargedAmount));
  if (rowsTotal !== section.total) {
    throw new TotalsMismatchError(`${sectionName} rows do not add up to the section total line`);
  }
}

/** Check that the rows' discounts add up to the discount total, and that the net total is the total less it. */
export function assertDiscountsAddUp(section: DomesticSectionTotals): void {
  const rowDiscounts = sumMinorUnits(section.transactions.map((transaction) => transaction.discountAmount ?? 0));
  if (rowDiscounts !== section.discountTotal || section.grossTotal - section.discountTotal !== section.total) {
    throw new TotalsMismatchError('domestic discounts do not add up to the discount and net total lines');
  }
}
