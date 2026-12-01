import type { CategoryId } from '@statement/core';
import type { CSSProperties, ReactNode } from 'react';

/** A number isolated from bidi reordering, with tabular digits (`<bdi class="num">`). */
export function Num({ children }: { readonly children: ReactNode }) {
  return <bdi className="num">{children}</bdi>;
}

/** The CSS variable holding a category's color, e.g. `var(--cat-travel)`. */
export function categoryColorVar(categoryId: CategoryId): string {
  return `var(--cat-${categoryId})`;
}

/** Inline style that sets `--c` to the category color, which report.css reads. */
export function categoryColorStyle(categoryId: CategoryId): CSSProperties {
  // A custom property is not a key of CSSProperties, but a string record is assignable to it.
  const style: Record<string, string> = { '--c': categoryColorVar(categoryId) };
  return style;
}

/** The anchor id of a category group, e.g. `cat-travel`. */
export function categoryAnchorId(categoryId: CategoryId): string {
  return `cat-${categoryId}`;
}

/** The three-column table (date, merchant, amount) used by category groups and pending rows. */
export function RowTable({ children }: { readonly children: ReactNode }) {
  return (
    <table>
      <colgroup>
        <col className="c-date" />
        <col />
        <col className="c-amt" />
      </colgroup>
      <tbody>{children}</tbody>
    </table>
  );
}
