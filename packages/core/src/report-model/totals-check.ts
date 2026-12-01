import { TotalsMismatchError } from '../errors/statement-error.js';
import { sumMinorUnits } from '../money/minor-units.js';
import type { MinorUnits, ParsedStatement } from '../types/statement.types.js';

/**
 * Check that the charged rows add up to both the charged section's total row and the
 * header's total to charge, and return that sum. A file that does not add up must never
 * become a report, because a wrong report is worse than none.
 */
export function verifyTotals(statement: ParsedStatement): MinorUnits {
  const chargedSum = sumMinorUnits(statement.charged.map((transaction) => transaction.chargedAmount));
  if (chargedSum !== statement.chargedSectionTotal) {
    throw new TotalsMismatchError('charged rows do not add up to the section total row');
  }
  if (chargedSum !== statement.header.headerTotal) {
    throw new TotalsMismatchError('charged rows do not add up to the header total');
  }
  return chargedSum;
}
