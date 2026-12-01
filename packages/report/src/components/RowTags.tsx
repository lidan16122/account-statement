import { CategorySource, TransactionFlag, type ReportTransaction } from '@statement/core';
import type { ReactElement } from 'react';
import { COPY } from '../copy/he.js';
import { formatMoney } from '../format/money.js';
import { Num } from './primitives.js';

type TagBuilder = (transaction: ReportTransaction) => ReactElement[];

/**
 * Each builder adds the tags for one condition; the array order is the order the design
 * requires (refund, installment, foreign currency, foreign website, standing order, discount,
 * uncategorized).
 */
const TAG_BUILDERS: readonly TagBuilder[] = [
  (row) => (row.isRefund ? [<span key="refund" className="tag tag-save">{COPY.tags.refund}</span>] : []),
  (row) =>
    row.installment
      ? [
          <span key="installment" className="tag">
            {COPY.tags.installmentPrefix}
            {row.installment.number}
            {COPY.tags.installmentOf}
            {row.installment.total}
          </span>,
          <span key="installment-total" className="tag">
            {COPY.tags.installmentTotalPrefix}
            <Num>{formatMoney(row.originalAmount, row.originalCurrency)}</Num>
          </span>,
        ]
      : [],
  (row) =>
    row.originalCurrency === row.chargeCurrency
      ? []
      : [
          <span key="original" className="tag">
            {COPY.tags.originalAmountPrefix}
            <Num>{formatMoney(row.originalAmount, row.originalCurrency)}</Num>
          </span>,
        ],
  (row) => (row.flags.includes(TransactionFlag.ForeignWebsite) ? [<span key="foreign-website" className="tag">{COPY.tags.foreignWebsite}</span>] : []),
  (row) => (row.flags.includes(TransactionFlag.StandingOrder) ? [<span key="standing-order" className="tag">{COPY.tags.standingOrder}</span>] : []),
  (row) =>
    row.flags.includes(TransactionFlag.Discount) && row.discountAmount !== undefined
      ? [
          <span key="discount" className="tag tag-save">
            {COPY.tags.discountPrefix}
            <Num>{formatMoney(row.discountAmount, row.chargeCurrency)}</Num>
          </span>,
        ]
      : [],
  (row) =>
    row.categorySource === CategorySource.Fallback ? [<span key="uncategorized" className="tag tag-review">{COPY.tags.uncategorized}</span>] : [],
];

/** The tags after a merchant name; renders nothing when the row has none. */
export function RowTags({ transaction }: { readonly transaction: ReportTransaction }) {
  const tags = TAG_BUILDERS.flatMap((build) => build(transaction));
  return tags.length === 0 ? null : <span className="tags">{tags}</span>;
}
