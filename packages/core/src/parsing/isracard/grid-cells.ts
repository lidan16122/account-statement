import { cleanText, toComparableText } from '../../text/normalize-text.js';
import type { CellValue } from '../../xlsx/read-sheet-grid.js';

/** Rows of a worksheet, as the Isracard parser walks them. */
export type GridRows = readonly (readonly CellValue[])[];

/** A cell found by a search, with the text it matched on. */
export interface FoundCell {
  readonly rowIndex: number;
  readonly columnIndex: number;
  readonly cell: CellValue;
  /** The comparison text the predicate matched. */
  readonly text: string;
}

/** Display text of a cell: bidi controls stripped, whitespace collapsed; '' for empty cells. */
export function cellDisplayText(cell: CellValue | undefined): string {
  if (cell === null || cell === undefined) {
    return '';
  }
  return cleanText(String(cell));
}

/** Comparison text of a cell: the display text with quotes normalized. */
export function cellComparableText(cell: CellValue | undefined): string {
  if (cell === null || cell === undefined) {
    return '';
  }
  return toComparableText(String(cell));
}

/** True when every cell in the row is empty or whitespace. */
export function isBlankRow(row: readonly CellValue[]): boolean {
  return row.every((cell) => cellDisplayText(cell) === '');
}

/** The first cell, in row order, whose comparison text satisfies the predicate. */
export function findCell(rows: GridRows, matches: (text: string) => boolean): FoundCell | undefined {
  for (const [rowIndex, row] of rows.entries()) {
    const columnIndex = row.findIndex((cell) => matches(cellComparableText(cell)));
    const cell = row[columnIndex];
    if (cell !== undefined) {
      return { rowIndex, columnIndex, cell, text: cellComparableText(cell) };
    }
  }
  return undefined;
}

/** Index of the first row holding a cell whose comparison text equals `label`. */
export function findRowWithCell(rows: GridRows, label: string, fromIndex = 0): number | undefined {
  for (let rowIndex = fromIndex; rowIndex < rows.length; rowIndex += 1) {
    if (rows[rowIndex]?.some((cell) => cellComparableText(cell) === label)) {
      return rowIndex;
    }
  }
  return undefined;
}
