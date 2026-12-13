import { Currency } from '../../enums/currency.js';
import { UnknownFormatError } from '../../errors/statement-error.js';
import type { ChargedTransaction } from '../../types/statement.types.js';
import { ABROAD_COLUMNS, SectionTitle, TransactionIdPrefix, type AbroadColumn } from './pdf-labels.js';
import type { PdfLine } from './pdf-lines.js';
import { readPdfSection, type PdfSectionTotals } from './pdf-section-reader.js';
import type { TableLine } from './pdf-table.js';
import { findLeadingDate, parsePdfCurrencyAmount, requireMerchant, requirePdfAmount } from './pdf-values.js';

/**
 * Read "רכישות בחו"ל". A purchase is the line with a date; the lines under it (the city, the
 * "**פ.עמלה" fee breakdown) are skipped, because the charged column already includes the net fee.
 * Returns undefined when the notice has no abroad purchases.
 */
export function readAbroadSection(lines: readonly PdfLine[]): PdfSectionTotals | undefined {
  const section = readPdfSection(lines, SectionTitle.Abroad, ABROAD_COLUMNS);
  if (!section) {
    return undefined;
  }
  const purchases = section.rows.filter((row) => findLeadingDate(row.cells.purchaseDate) !== undefined);
  return {
    transactions: purchases.map((row, index) => toAbroadTransaction(row, index)),
    total: requirePdfAmount(section.totalLines[0].cells.chargedAmount, 'abroad total'),
  };
}

function toAbroadTransaction(row: TableLine<AbroadColumn>, index: number): ChargedTransaction {
  const original = parsePdfCurrencyAmount(row.cells.originalAmount);
  if (!original) {
    throw new UnknownFormatError('abroad original amount is not an amount with its currency');
  }
  const chargedAmount = requirePdfAmount(row.cells.chargedAmount, 'abroad charged amount');
  return {
    id: `${TransactionIdPrefix.Abroad}-${index + 1}`,
    purchaseDate: findLeadingDate(row.cells.purchaseDate) ?? '',
    merchant: requireMerchant(row.cells.merchant),
    originalAmount: original.amount,
    originalCurrency: original.currency,
    chargedAmount,
    chargeCurrency: Currency.ILS,
    isRefund: chargedAmount < 0,
    flags: [],
    rawDetails: [],
  };
}
