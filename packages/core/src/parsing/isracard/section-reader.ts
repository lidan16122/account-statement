import { UnknownFormatError } from '../../errors/statement-error.js';
import type { CellValue } from '../../xlsx/read-sheet-grid.js';
import { cellComparableText, isBlankRow, type GridRows } from './grid-cells.js';
import { ColumnLabel, SectionTitle, TOTAL_ROW_PREFIX, type ColumnKey } from './isracard-labels.js';

/** One section of the export: its column map, its data rows and its total row. */
export interface SectionTable<K extends ColumnKey> {
  readonly columns: Readonly<Record<K, number>>;
  readonly dataRows: GridRows;
  readonly totalRow: readonly CellValue[];
}

const SECTION_TITLES: readonly string[] = Object.values(SectionTitle);

/**
 * Read the section whose title sits on `titleRowIndex`: the next non-blank row is the header,
 * columns are mapped by header text, and data rows run until the row whose merchant cell
 * starts with סה"כ.
 */
export function readSection<K extends ColumnKey>(
  rows: GridRows,
  titleRowIndex: number,
  columnKeys: readonly (K | 'merchant')[],
): SectionTable<K | 'merchant'> {
  const headerRowIndex = findNextNonBlankRow(rows, titleRowIndex + 1);
  const columns = mapColumns(rows[headerRowIndex] ?? [], columnKeys);
  const dataRows: (readonly CellValue[])[] = [];
  for (let rowIndex = headerRowIndex + 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex] ?? [];
    if (isTotalRow(row, columns.merchant)) {
      return { columns, dataRows, totalRow: row };
    }
    assertNotNextSection(row);
    if (!isBlankRow(row)) {
      dataRows.push(row);
    }
  }
  throw new UnknownFormatError('section has no total row');
}

function findNextNonBlankRow(rows: GridRows, fromIndex: number): number {
  for (let rowIndex = fromIndex; rowIndex < rows.length; rowIndex += 1) {
    if (!isBlankRow(rows[rowIndex] ?? [])) {
      return rowIndex;
    }
  }
  throw new UnknownFormatError('section has no header row');
}

function mapColumns<K extends ColumnKey>(headerRow: readonly CellValue[], columnKeys: readonly K[]): Record<K, number> {
  const headerTexts = headerRow.map(cellComparableText);
  const columns = {} as Record<K, number>;
  for (const key of columnKeys) {
    const index = headerTexts.indexOf(ColumnLabel[key]);
    if (index < 0) {
      throw new UnknownFormatError(`section is missing the "${ColumnLabel[key]}" column`);
    }
    columns[key] = index;
  }
  return columns;
}

function isTotalRow(row: readonly CellValue[], merchantColumn: number): boolean {
  return cellComparableText(row[merchantColumn]).startsWith(TOTAL_ROW_PREFIX);
}

function assertNotNextSection(row: readonly CellValue[]): void {
  if (row.some((cell) => SECTION_TITLES.includes(cellComparableText(cell)))) {
    throw new UnknownFormatError('section ends without a total row');
  }
}
