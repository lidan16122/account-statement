import type { ReportModel } from '@statement/core';
import { COPY, formatTransactionCount } from '../copy/he.js';
import { formatFullDate } from '../format/dates.js';

/** Page title and lede: how many transactions, when they are charged, and whether the charge is final. */
export function Masthead({ model }: { readonly model: ReportModel }) {
  const { statement, totals } = model;
  return (
    <header className="masthead">
      <h1>
        {COPY.titlePrefix}
        {statement.billingMonthLabel}
      </h1>
      <p className="lede">
        {formatTransactionCount(totals.transactionCount)} {COPY.chargeOnPrefix}
        {formatFullDate(statement.chargeDate)}
        {COPY.sentenceEnd}
        {statement.isFinal ? null : COPY.notFinalSuffix}
      </p>
    </header>
  );
}
