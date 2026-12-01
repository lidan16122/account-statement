import { Currency, type ReportCategory } from '@statement/core';
import { formatTransactionCount } from '../copy/he.js';
import { formatMoney } from '../format/money.js';
import { formatShare } from '../format/ratios.js';
import { ChevronIcon } from './icons.js';
import { categoryAnchorId, categoryColorStyle, Num, RowTable } from './primitives.js';
import { TransactionRow } from './TransactionRow.js';

/** A collapsible group of one category's transactions, open by default. */
export function CategoryGroup({ category }: { readonly category: ReportCategory }) {
  return (
    <section className="group" id={categoryAnchorId(category.id)} style={categoryColorStyle(category.id)}>
      <details open>
        <summary>
          <ChevronIcon />
          <h2>{category.name}</h2>
          <span className="g-count">{formatTransactionCount(category.count)}</span>
          <span className="g-pct">
            <Num>{formatShare(category.share)}</Num>
          </span>
          <span className="g-sum">
            <Num>{formatMoney(category.total, Currency.ILS)}</Num>
          </span>
        </summary>
        <RowTable>
          {category.transactions.map((transaction) => (
            <TransactionRow key={transaction.id} transaction={transaction} />
          ))}
        </RowTable>
      </details>
    </section>
  );
}
