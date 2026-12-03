import { Currency, type ReportCategory } from '@statement/core';
import { COPY } from '../copy/he.js';
import { formatMoney } from '../format/money.js';
import { formatShare } from '../format/ratios.js';
import { buildBreakdownRows, type BreakdownRow } from '../layout/report-layout.js';
import { categoryAnchorId, categoryColorStyle, Num } from './primitives.js';

/** The categories with transactions, each with amount, share and bar, linking to its group. */
export function Breakdown({ categories }: { readonly categories: readonly ReportCategory[] }) {
  return (
    <ol className="breakdown" aria-label={COPY.breakdownAriaLabel}>
      {buildBreakdownRows(categories).map((row) => (
        <BreakdownItem key={row.category.id} row={row} />
      ))}
    </ol>
  );
}

function BreakdownItem({ row: { category, barWidth } }: { readonly row: BreakdownRow }) {
  return (
    <li style={categoryColorStyle(category.id)}>
      <a className="bd-row" href={`#${categoryAnchorId(category.id)}`}>
        <span className="sw" aria-hidden="true" />
        <span className="bd-name">{category.name}</span>
        <span className="bd-amt">
          <Num>{formatMoney(category.total, Currency.ILS)}</Num>
        </span>
        <span className="bd-pct">
          <Num>{formatShare(category.share)}</Num>
        </span>
        <span className="bar" aria-hidden="true">
          <span style={{ width: barWidth }} />
        </span>
      </a>
    </li>
  );
}
