import type { CategoryId, CategorySource } from '../enums/category-id.js';
import type { Issuer } from '../enums/currency.js';
import type { TransactionFlag } from '../enums/transaction-flag.js';
import type { CurrencyCode, Installment, IsoDate, MinorUnits, YearMonth } from './statement.types.js';

/**
 * The contract between core and the report renderer (see the statement-report-design skill).
 * Every amount is integer minor units; shares are ratios between 0 and 1 with four decimals.
 */
export interface ReportModel {
  readonly schemaVersion: typeof REPORT_SCHEMA_VERSION;
  readonly statement: ReportStatement;
  readonly totals: ReportTotals;
  /** All twenty categories, in the fixed order, including empty ones. */
  readonly categories: readonly ReportCategory[];
  readonly pending: ReportPending;
}

/**
 * Version 3: twenty categories (MAX's list) chosen by the LLM, so the sources are llm, issuer and
 * fallback. Version 2 made amounts integer agorot; version 1 used decimal shekels.
 */
export const REPORT_SCHEMA_VERSION = 3;

export interface ReportStatement {
  readonly issuer: Issuer;
  readonly cardName: string;
  readonly last4: string;
  readonly holder: string;
  readonly billingMonth: YearMonth;
  readonly billingMonthLabel: string;
  readonly chargeDate: IsoDate;
  readonly isFinal: boolean;
  readonly creditLimit?: MinorUnits;
  readonly creditRemaining?: MinorUnits;
  readonly creditLimitScope?: string;
  readonly sourceFileName: string;
}

export interface ReportTotals {
  readonly charged: MinorUnits;
  readonly transactionCount: number;
  /** The total the source file states. */
  readonly sourceTotal: MinorUnits;
  /** True only when the charged rows add up to the file's totals; the renderer refuses false. */
  readonly verified: boolean;
}

export interface ReportCategory {
  readonly id: CategoryId;
  readonly name: string;
  readonly total: MinorUnits;
  /** total ÷ the month's charged total, rounded to four decimals. */
  readonly share: number;
  readonly count: number;
  /** Sorted by purchase date descending, then id descending. */
  readonly transactions: readonly ReportTransaction[];
}

export interface ReportTransaction {
  readonly id: string;
  readonly purchaseDate: IsoDate;
  readonly merchant: string;
  readonly originalAmount: MinorUnits;
  readonly originalCurrency: CurrencyCode;
  readonly chargedAmount: MinorUnits;
  readonly chargeCurrency: CurrencyCode;
  readonly flags: readonly TransactionFlag[];
  readonly installment?: Installment;
  readonly discountAmount?: MinorUnits;
  readonly isRefund?: boolean;
  readonly categoryId: CategoryId;
  readonly categorySource: CategorySource;
}

export interface ReportPending {
  readonly total: MinorUnits;
  readonly transactions: readonly ReportPendingTransaction[];
}

export interface ReportPendingTransaction {
  readonly purchaseDate: IsoDate;
  readonly merchant: string;
  readonly originalAmount: MinorUnits;
  readonly originalCurrency: CurrencyCode;
  readonly categoryId: CategoryId;
  readonly categorySource: CategorySource;
  readonly flags: readonly TransactionFlag[];
}
