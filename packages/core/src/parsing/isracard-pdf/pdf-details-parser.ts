import { TransactionFlag } from '../../enums/transaction-flag.js';
import { parseAmountText } from '../../money/minor-units.js';
import { normalizeQuotes } from '../../text/normalize-text.js';
import type { TransactionDetails } from '../../types/statement.types.js';
import { parseInstallment } from '../isracard/details-parser.js';
import { DISCOUNT_DETAIL_PATTERN, STANDING_ORDER_CARD_PRESENCE } from './pdf-labels.js';

/**
 * Read a domestic row's "פירוט נוסף" text (its wrapped lines already joined) and its "כרטיס
 * בעסקה" value. A discount and an installment become fields, a standing order a flag; anything
 * else, such as a BIT transfer's recipient, is kept verbatim in rawDetails and never displayed.
 */
export function parsePdfDetails(details: string, cardPresence: string): TransactionDetails {
  const flags = normalizeQuotes(cardPresence) === STANDING_ORDER_CARD_PRESENCE ? [TransactionFlag.StandingOrder] : [];
  if (details === '') {
    return { flags, rawDetails: [] };
  }
  const comparable = normalizeQuotes(details);
  const discountAmount = parseAmountText(DISCOUNT_DETAIL_PATTERN.exec(comparable)?.groups?.['amount'] ?? '');
  if (discountAmount !== undefined) {
    return { flags: [...flags, TransactionFlag.Discount], discountAmount, rawDetails: [] };
  }
  const installment = parseInstallment(comparable);
  if (installment) {
    return { flags, installment, rawDetails: [] };
  }
  return { flags, rawDetails: [details] };
}
