import { Currency } from '../../enums/currency.js';
import { UnknownFormatError } from '../../errors/statement-error.js';
import { parseAmountText } from '../../money/minor-units.js';
import { normalizeQuotes } from '../../text/normalize-text.js';
import type { ChargedTransaction, IsoDate, MinorUnits } from '../../types/statement.types.js';
import { parsePdfDetails } from './pdf-details-parser.js';
import { DISCOUNT_TOTAL_PATTERN, DOMESTIC_COLUMNS, SectionTitle, TransactionIdPrefix, type DomesticColumn } from './pdf-labels.js';
import type { PdfLine } from './pdf-lines.js';
import { readPdfSection, type PdfSectionTotals } from './pdf-section-reader.js';
import type { TableLine } from './pdf-table.js';
import { findLeadingDate, requireMerchant, requirePdfAmount } from './pdf-values.js';

/** The domestic section's totals: before discounts, the discounts, and the net total it charges. */
export interface DomesticSectionTotals extends PdfSectionTotals {
  readonly grossTotal: MinorUnits;
  readonly discountTotal: MinorUnits;
}

/** A dated purchase, or a dateless fee block such as "עמלת רכישת מט"ח בארץ" with its VAT lines. */
const EntryKind = {
  Purchase: 'purchase',
  Fee: 'fee',
} as const;

type EntryKind = (typeof EntryKind)[keyof typeof EntryKind];

interface Entry {
  readonly kind: EntryKind;
  readonly lines: [TableLine<DomesticColumn>, ...TableLine<DomesticColumn>[]];
}

/**
 * Read "עסקות שחויבו / זוכו - בארץ". A line with a date starts a purchase, a dateless line with a
 * merchant starts a fee, and any other line continues the entry above it (wrapped details, VAT
 * lines). A club discount is taken off its row, as the xlsx export does, so the rows add up to
 * the net total. Fees have no purchase date and are dated on the charge date.
 */
export function readDomesticSection(lines: readonly PdfLine[], chargeDate: IsoDate): DomesticSectionTotals | undefined {
  const section = readPdfSection(lines, SectionTitle.Domestic, DOMESTIC_COLUMNS);
  if (!section) {
    return undefined;
  }
  const [totalLine, netTotalLine] = section.totalLines;
  const grossTotal = requirePdfAmount(totalLine.cells.chargedAmount, 'domestic total');
  return {
    transactions: toTransactions(groupEntries(section.rows), chargeDate),
    grossTotal,
    discountTotal: parseAmountText(DISCOUNT_TOTAL_PATTERN.exec(normalizeQuotes(totalLine.text))?.groups?.['amount'] ?? '') ?? 0,
    total: netTotalLine ? requirePdfAmount(netTotalLine.cells.chargedAmount, 'domestic net total') : grossTotal,
  };
}

function groupEntries(rows: readonly TableLine<DomesticColumn>[]): Entry[] {
  const entries: Entry[] = [];
  for (const row of rows) {
    if (findLeadingDate(row.cells.purchaseDate) !== undefined) {
      entries.push({ kind: EntryKind.Purchase, lines: [row] });
    } else if (row.cells.merchant !== '') {
      entries.push({ kind: EntryKind.Fee, lines: [row] });
    } else {
      entries.at(-1)?.lines.push(row);
    }
  }
  return entries;
}

function toTransactions(entries: readonly Entry[], chargeDate: IsoDate): ChargedTransaction[] {
  const purchases = entries.filter((entry) => entry.kind === EntryKind.Purchase).map((entry, index) => toPurchase(entry, index));
  const fees = entries.filter((entry) => entry.kind === EntryKind.Fee).map((entry, index) => toFee(entry, index, chargeDate));
  return [...purchases, ...fees];
}

function toPurchase({ lines }: Entry, index: number): ChargedTransaction {
  const [first] = lines;
  const details = parsePdfDetails(joinDetails(lines), first.cells.cardPresence);
  const chargedAmount = requirePdfAmount(first.cells.chargedAmount, 'domestic charged amount') - (details.discountAmount ?? 0);
  return {
    id: `${TransactionIdPrefix.Domestic}-${index + 1}`,
    purchaseDate: findLeadingDate(first.cells.purchaseDate) ?? '',
    merchant: requireMerchant(first.cells.merchant),
    originalAmount: requirePdfAmount(first.cells.originalAmount, 'domestic deal amount'),
    originalCurrency: Currency.ILS,
    chargedAmount,
    chargeCurrency: Currency.ILS,
    isRefund: chargedAmount < 0,
    ...details,
  };
}

function toFee({ lines }: Entry, index: number, chargeDate: IsoDate): ChargedTransaction {
  const amounts = lines.map((line) => line.cells.chargedAmount).filter((text) => text !== '');
  const [amountText] = amounts;
  if (amounts.length !== 1 || amountText === undefined) {
    throw new UnknownFormatError('fee block does not hold exactly one charged amount');
  }
  const chargedAmount = requirePdfAmount(amountText, 'fee charged amount');
  return {
    id: `${TransactionIdPrefix.Fee}-${index + 1}`,
    purchaseDate: chargeDate,
    merchant: requireMerchant(lines[0].cells.merchant),
    originalAmount: chargedAmount,
    originalCurrency: Currency.ILS,
    chargedAmount,
    chargeCurrency: Currency.ILS,
    isRefund: chargedAmount < 0,
    flags: [],
    rawDetails: lines.map((line) => line.cells.details).filter((text) => text !== ''),
  };
}

/** A row's details, with the lines it wrapped onto joined back into one text. */
function joinDetails(lines: readonly TableLine<DomesticColumn>[]): string {
  return lines
    .map((line) => line.cells.details)
    .filter((text) => text !== '')
    .join(' ');
}
