/**
 * Facts read from a row's "פירוט נוסף" cell. A foreign website is not a foreign currency:
 * a foreign site can charge in shekels, so the two stay separate.
 */
export const TransactionFlag = {
  ForeignWebsite: 'foreignWebsite',
  StandingOrder: 'standingOrder',
  Discount: 'discount',
} as const;

export type TransactionFlag = (typeof TransactionFlag)[keyof typeof TransactionFlag];
