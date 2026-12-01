import { Currency, type MinorUnits, type ReportModel } from '@statement/core';
import { COPY } from '../copy/he.js';
import { formatMoney } from '../format/money.js';
import { Num } from './primitives.js';

/** Verification line, credit-limit line (when the file states the limit) and the categorization note. */
export function ReportFooter({ model }: { readonly model: ReportModel }) {
  const { statement, totals } = model;
  return (
    <footer>
      <p>
        <span className="ok">{COPY.footer.verifiedMark}</span>
        {COPY.footer.verifiedPrefix}
        {totals.transactionCount}
        {COPY.footer.verifiedCountSuffix}
        <Num>{formatMoney(totals.charged, Currency.ILS)}</Num>
        {COPY.footer.verifiedSuffix}
      </p>
      {statement.creditLimit !== undefined && statement.creditRemaining !== undefined ? (
        <CreditLine limit={statement.creditLimit} remaining={statement.creditRemaining} scope={statement.creditLimitScope} />
      ) : null}
      <p>{COPY.footer.categorization}</p>
    </footer>
  );
}

interface CreditLineProps {
  readonly limit: MinorUnits;
  readonly remaining: MinorUnits;
  readonly scope: string | undefined;
}

function CreditLine({ limit, remaining, scope }: CreditLineProps) {
  return (
    <p>
      {COPY.footer.creditLimitPrefix}
      <Num>{formatMoney(limit, Currency.ILS)}</Num>
      {COPY.footer.creditRemainingPrefix}
      <Num>{formatMoney(remaining, Currency.ILS)}</Num>
      {COPY.sentenceEnd}
      {scope === undefined ? null : `${COPY.footer.creditScopePrefix}${scope}${COPY.sentenceEnd}`}
    </p>
  );
}
