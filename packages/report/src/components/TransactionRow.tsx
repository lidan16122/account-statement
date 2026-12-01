import { TransactionFlag, type ReportTransaction } from '@statement/core';
import { formatDayMonth } from '../format/dates.js';
import { formatMoney } from '../format/money.js';
import { Num } from './primitives.js';
import { RowTags } from './RowTags.js';

/** One charged transaction: date, merchant with tags, and the charged amount. */
export function TransactionRow({ transaction }: { readonly transaction: ReportTransaction }) {
  return (
    <tr>
      <td className="date">
        <Num>{formatDayMonth(transaction.purchaseDate)}</Num>
      </td>
      <td className="merchant">
        <span className="name">{transaction.merchant}</span>
        <RowTags transaction={transaction} />
      </td>
      <AmountCell transaction={transaction} />
    </tr>
  );
}

/**
 * The charged amount. Only a discount strikes through the original price; installments are
 * also charged less than the original, but they must not look discounted.
 */
function AmountCell({ transaction }: { readonly transaction: ReportTransaction }) {
  const charged = <Num>{formatMoney(transaction.chargedAmount, transaction.chargeCurrency)}</Num>;
  if (transaction.flags.includes(TransactionFlag.Discount)) {
    return (
      <td className="amt">
        <s className="was">
          <Num>{formatMoney(transaction.originalAmount, transaction.originalCurrency)}</Num>
        </s>
        {charged}
      </td>
    );
  }
  return <td className={transaction.isRefund ? 'amt refund' : 'amt'}>{charged}</td>;
}
