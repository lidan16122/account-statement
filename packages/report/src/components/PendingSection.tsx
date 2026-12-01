import { Currency, type ReportPending, type ReportPendingTransaction } from '@statement/core';
import { COPY } from '../copy/he.js';
import { formatDayMonth } from '../format/dates.js';
import { formatMoney } from '../format/money.js';
import { categoryColorStyle, Num, RowTable } from './primitives.js';

const PENDING_TITLE_ID = 'pending-title';

/** Transactions not yet captured: shown for reference, never counted in any total. */
export function PendingSection({ pending }: { readonly pending: ReportPending }) {
  if (pending.transactions.length === 0) {
    return null;
  }
  return (
    <section className="pending" aria-labelledby={PENDING_TITLE_ID}>
      <div className="p-head">
        <h2 id={PENDING_TITLE_ID}>{COPY.pendingTitle}</h2>
        <span className="g-sum">
          <Num>{formatMoney(pending.total, Currency.ILS)}</Num>
        </span>
      </div>
      <p className="p-note">{COPY.pendingNote}</p>
      <RowTable>
        {pending.transactions.map((transaction, index) => (
          <PendingRow key={`${transaction.purchaseDate}-${index}`} transaction={transaction} />
        ))}
      </RowTable>
    </section>
  );
}

function PendingRow({ transaction }: { readonly transaction: ReportPendingTransaction }) {
  return (
    <tr>
      <td className="date">
        <Num>{formatDayMonth(transaction.purchaseDate)}</Num>
      </td>
      <td className="merchant">
        <span className="dot" style={categoryColorStyle(transaction.categoryId)} aria-hidden="true" />
        <span className="name">{transaction.merchant}</span>
      </td>
      <td className="amt">
        <Num>{formatMoney(transaction.originalAmount, transaction.originalCurrency)}</Num>
      </td>
    </tr>
  );
}
