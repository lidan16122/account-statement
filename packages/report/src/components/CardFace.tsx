import { Currency, type ReportModel } from '@statement/core';
import { COPY } from '../copy/he.js';
import { formatFullDate } from '../format/dates.js';
import { formatMoney } from '../format/money.js';
import { buildStripeSegments } from '../layout/report-layout.js';
import { ChipIcon } from './icons.js';
import { categoryColorVar, Num } from './primitives.js';

/** The credit-card face: tier, due date, total, holder, last digits and the category stripe. */
export function CardFace({ model }: { readonly model: ReportModel }) {
  const { statement, totals } = model;
  const total = formatMoney(totals.charged, Currency.ILS);
  return (
    <figure className="card" aria-label={`${COPY.cardAriaLabelPrefix}${total}`}>
      <div className="card-top">
        <span className="tier">{statement.cardName}</span>
        <ChipIcon />
      </div>
      <div className="card-mid">
        <span className="due">
          {COPY.chargeOnPrefix}
          {formatFullDate(statement.chargeDate)}
        </span>
        <span className="total">
          <Num>{total}</Num>
        </span>
      </div>
      <div className="card-bottom">
        <span>{statement.holder}</span>
        <bdi className="pan num">
          {COPY.panMask}
          {statement.last4}
        </bdi>
      </div>
      <CardStripe model={model} />
    </figure>
  );
}

function CardStripe({ model }: { readonly model: ReportModel }) {
  return (
    <div className="stripe" aria-hidden="true">
      {buildStripeSegments(model.categories).map(({ category, width }) => (
        <span key={category.id} style={{ width, background: categoryColorVar(category.id) }} title={category.name} />
      ))}
    </div>
  );
}
