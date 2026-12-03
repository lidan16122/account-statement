import type { CategoryAssignment } from '../categorize/category-assignments.js';
import type { Categorizer } from '../categorize/categorizer.js';
import { CATEGORY_CATALOG, type CategoryDefinition } from '../categorize/category-catalog.js';
import { sumMinorUnits } from '../money/minor-units.js';
import {
  REPORT_SCHEMA_VERSION,
  type ReportCategory,
  type ReportModel,
  type ReportPendingTransaction,
  type ReportStatement,
  type ReportTransaction,
} from '../types/report-model.types.js';
import type { ChargedTransaction, MinorUnits, ParsedStatement, PendingTransaction } from '../types/statement.types.js';
import { verifyTotals } from './totals-check.js';

/** Shares carry four decimals (basis points), matching the report contract. */
const SHARE_SCALE = 10_000;

/**
 * Turn a parsed statement into the report model: verify the totals, categorize every row,
 * and precompute every total, share and count so the renderer only formats. The totals are
 * checked first, so a statement that will be rejected is never sent to the categorizer's LLM.
 */
export async function buildReportModel(statement: ParsedStatement, categorizer: Categorizer, sourceFileName: string): Promise<ReportModel> {
  const charged = verifyTotals(statement);
  const assignments = await categorizer.categorizeAll(listMerchants(statement));
  const transactions = statement.charged.map((row) => toReportTransaction(row, assignments.get(row.merchant)));
  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    statement: toReportStatement(statement, sourceFileName),
    totals: { charged, transactionCount: transactions.length, sourceTotal: statement.header.headerTotal, verified: true },
    categories: CATEGORY_CATALOG.map((category) => buildCategory(category, transactions, charged)),
    pending: {
      total: statement.pendingSectionTotal,
      transactions: statement.pending.map((row) => toReportPending(row, assignments.get(row.merchant))).sort(byDateDescending),
    },
  };
}

/** total ÷ charged with four decimals, in integer arithmetic; 0 when nothing was charged. */
export function calculateShare(total: MinorUnits, charged: MinorUnits): number {
  return charged === 0 ? 0 : Math.round((total * SHARE_SCALE) / charged) / SHARE_SCALE;
}

/** Every merchant of the charged and pending sections, so one categorization batch covers the upload. */
function listMerchants({ charged, pending }: ParsedStatement): string[] {
  return [...charged, ...pending].map((row) => row.merchant);
}

function toReportStatement({ header }: ParsedStatement, sourceFileName: string): ReportStatement {
  const { headerTotal: _headerTotal, ...statement } = header;
  return { ...statement, sourceFileName };
}

function buildCategory(category: CategoryDefinition, transactions: readonly ReportTransaction[], charged: MinorUnits): ReportCategory {
  const members = transactions.filter((transaction) => transaction.categoryId === category.id).sort(byDateThenIdDescending);
  const total = sumMinorUnits(members.map((transaction) => transaction.chargedAmount));
  return { ...category, total, share: calculateShare(total, charged), count: members.length, transactions: members };
}

function toReportTransaction(row: ChargedTransaction, assignment: CategoryAssignment): ReportTransaction {
  const { rawDetails: _rawDetails, isRefund, ...rest } = row;
  return {
    ...rest,
    ...(isRefund ? { isRefund } : {}),
    categoryId: assignment.categoryId,
    categorySource: assignment.categorySource,
  };
}

function toReportPending(row: PendingTransaction, assignment: CategoryAssignment): ReportPendingTransaction {
  return { ...row, categoryId: assignment.categoryId, categorySource: assignment.categorySource, flags: [] };
}

function byDateDescending(left: { purchaseDate: string }, right: { purchaseDate: string }): number {
  return right.purchaseDate.localeCompare(left.purchaseDate);
}

function byDateThenIdDescending(left: ReportTransaction, right: ReportTransaction): number {
  return byDateDescending(left, right) || right.id.localeCompare(left.id, undefined, { numeric: true });
}
