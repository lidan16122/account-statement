import { Currency, type ReportCategory } from '@statement/core';
import { COPY } from '../copy/he.js';
import { formatMoney } from '../format/money.js';
import { formatShare } from '../format/ratios.js';
import { buildBreakdownRows, type BreakdownRow } from '../layout/report-layout.js';
import { categoryAnchorId, categoryColorStyle, Num } from './primitives.js';

/** The list of all nine categories with amount, share and bar; used ones link to their group. */
export function Breakdown({ categories }: { readonly categories: readonly ReportCategory[] }) {
  return (
    <ol className="breakdown" aria-label={COPY.breakdownAriaLabel}>
      {buildBreakdownRows(categories).map((row) => (
        <BreakdownItem key={row.category.id} row={row} />
      ))}
    </ol>
  );
}

function BreakdownItem({ row }: { readonly row: BreakdownRow }) {
  const { category, isEmpty } = row;
  if (isEmpty) {
    return (
      <li className="empty" style={categoryColorStyle(category.id)}>
        <div className="bd-row">
          <BreakdownCells row={row} />
        </div>
      </li>
    );
  }
  return (
    <li style={categoryColorStyle(category.id)}>
      <a className="bd-row" href={`#${categoryAnchorId(category.id)}`}>
        <BreakdownCells row={row} />
      </a>
    </li>
  );
}

function BreakdownCells({ row }: { readonly row: BreakdownRow }) {
  const { category, isEmpty, barWidth } = row;
  return (
    <>
      <span className="sw" aria-hidden="true" />
      <span className="bd-name">{category.name}</span>
      <span className="bd-amt">
        <Num>{formatMoney(category.total, Currency.ILS)}</Num>
      </span>
      <span className="bd-pct">{isEmpty ? null : <Num>{formatShare(category.share)}</Num>}</span>
      <span className="bar" aria-hidden="true">
        <span style={{ width: barWidth }} />
      </span>
    </>
  );
}
