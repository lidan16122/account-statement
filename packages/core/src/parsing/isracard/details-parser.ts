import { TransactionFlag } from '../../enums/transaction-flag.js';
import { parseCurrencyText } from '../../money/currency-text.js';
import type { Installment, MinorUnits, TransactionDetails } from '../../types/statement.types.js';
import type { CellValue } from '../../xlsx/read-sheet-grid.js';
import { cleanText, normalizeQuotes } from '../../text/normalize-text.js';
import { DetailLabel, DISCOUNT_PATTERN, INSTALLMENT_PATTERN } from './isracard-labels.js';

const LINE_BREAK = /\r?\n/;

/** Mutable collector used while reading one cell; frozen into TransactionDetails at the end. */
interface DetailsDraft {
  readonly flags: Set<TransactionFlag>;
  installment?: Installment;
  discountAmount?: MinorUnits;
  readonly rawDetails: string[];
}

/**
 * Read the "פירוט נוסף" cell: zero or more values, one per line. Known values become flags,
 * an installment or a discount amount; anything else is kept verbatim in rawDetails.
 */
export function parseDetails(cell: CellValue | undefined): TransactionDetails {
  const draft: DetailsDraft = { flags: new Set(), rawDetails: [] };
  const lines = typeof cell === 'string' ? cell.split(LINE_BREAK).map(cleanText) : [];
  for (const line of lines.filter((value) => value !== '')) {
    applyDetailLine(draft, line);
  }
  return {
    flags: [...draft.flags],
    rawDetails: draft.rawDetails,
    ...(draft.installment === undefined ? {} : { installment: draft.installment }),
    ...(draft.discountAmount === undefined ? {} : { discountAmount: draft.discountAmount }),
  };
}

function applyDetailLine(draft: DetailsDraft, line: string): void {
  const comparable = normalizeQuotes(line);
  if (comparable === DetailLabel.ForeignWebsite) {
    draft.flags.add(TransactionFlag.ForeignWebsite);
    return;
  }
  if (comparable === DetailLabel.StandingOrder) {
    draft.flags.add(TransactionFlag.StandingOrder);
    return;
  }
  const discountAmount = parseDiscountAmount(comparable);
  if (discountAmount !== undefined) {
    draft.flags.add(TransactionFlag.Discount);
    draft.discountAmount = discountAmount;
    return;
  }
  const installment = parseInstallment(comparable);
  if (installment) {
    draft.installment = installment;
    return;
  }
  draft.rawDetails.push(line);
}

function parseDiscountAmount(line: string): MinorUnits | undefined {
  const amountText = DISCOUNT_PATTERN.exec(line)?.groups?.['amount'];
  return amountText === undefined ? undefined : parseCurrencyText(amountText)?.amount;
}

/** Read "תשלום 2 מתוך 6" as an installment; undefined when the text is not a valid one. */
export function parseInstallment(line: string): Installment | undefined {
  const groups = INSTALLMENT_PATTERN.exec(line)?.groups;
  const installment = { number: Number(groups?.['number']), total: Number(groups?.['total']) };
  const isValid = installment.number >= 1 && installment.number <= installment.total;
  return groups && isValid ? installment : undefined;
}
