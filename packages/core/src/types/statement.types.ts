import type { Issuer } from '../enums/currency.js';
import type { TransactionFlag } from '../enums/transaction-flag.js';

/** Integer minor units of a currency: agorot for ILS, cents for USD. Never a float. */
export type MinorUnits = number;

/** Calendar date as `yyyy-MM-dd`. */
export type IsoDate = string;

/** Billing month as `yyyy-MM`. */
export type YearMonth = string;

/** ISO 4217 currency code, e.g. `ILS`. */
export type CurrencyCode = string;

/** One payment of a purchase split into equal installments. */
export interface Installment {
  readonly number: number;
  readonly total: number;
}

/** The facts in the export's header block. */
export interface StatementHeader {
  readonly issuer: Issuer;
  readonly cardName: string;
  readonly last4: string;
  readonly holder: string;
  readonly billingMonth: YearMonth;
  readonly billingMonthLabel: string;
  readonly chargeDate: IsoDate;
  readonly isFinal: boolean;
  /** Shared by every Isracard card in the bank account, so usage is never derived from it. */
  readonly creditLimit?: MinorUnits;
  readonly creditRemaining?: MinorUnits;
  readonly creditLimitScope?: string;
  /** The "total to charge" the header states. */
  readonly headerTotal: MinorUnits;
}

/** What the "פירוט נוסף" cell says about a row. */
export interface TransactionDetails {
  readonly flags: readonly TransactionFlag[];
  readonly installment?: Installment;
  readonly discountAmount?: MinorUnits;
  /** Values the parser does not recognize yet, kept verbatim instead of dropped. */
  readonly rawDetails: readonly string[];
}

/** A row of the charged section ("עסקאות למועד חיוב"). */
export interface ChargedTransaction extends TransactionDetails {
  /** The voucher number: the only unique id, since two rows can share date, merchant and amount. */
  readonly id: string;
  readonly purchaseDate: IsoDate;
  readonly merchant: string;
  readonly originalAmount: MinorUnits;
  readonly originalCurrency: CurrencyCode;
  readonly chargedAmount: MinorUnits;
  readonly chargeCurrency: CurrencyCode;
  readonly isRefund: boolean;
}

/** A row of the pending section ("עסקאות שטרם נקלטו"); never part of the month's total. */
export interface PendingTransaction {
  readonly purchaseDate: IsoDate;
  readonly merchant: string;
  readonly originalAmount: MinorUnits;
  readonly originalCurrency: CurrencyCode;
}

/** Everything the parser reads from one export, before categorization. */
export interface ParsedStatement {
  readonly header: StatementHeader;
  readonly charged: readonly ChargedTransaction[];
  /** The charged section's own total row. */
  readonly chargedSectionTotal: MinorUnits;
  readonly pending: readonly PendingTransaction[];
  /** The pending section's own total row; 0 when the file has no pending section. */
  readonly pendingSectionTotal: MinorUnits;
}
