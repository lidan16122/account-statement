import type { PdfTextRun } from '../../pdf/read-pdf-text.js';
import { toComparableText } from '../../text/normalize-text.js';
import type { ColumnSpec } from './pdf-labels.js';
import { ALIGNMENT_TOLERANCE, joinRuns, runRight, splitPhrases, type PdfLine, type PdfPhrase } from './pdf-lines.js';
import { isValueText } from './pdf-values.js';

/**
 * How far (points) the leftmost column's text reaches past its header toward the page edge.
 * The details column runs about 55pt past "פירוט נוסף"; page numbers in the margin sit further out.
 */
const LEFT_COLUMN_OVERHANG = 60;

/** Where one column's text sits: runs whose right edge falls in (minRight, maxRight]. */
interface ColumnBand<K extends string> {
  readonly key: K;
  readonly minRight: number;
  readonly maxRight: number;
}

/** A table's columns as horizontal bands, read from its header line. */
export interface TableLayout<K extends string> {
  readonly bands: readonly ColumnBand<K>[];
  readonly minRight: number;
  readonly maxRight: number;
}

/** One line of a table, split into its columns. */
export interface TableLine<K extends string> {
  readonly cells: Readonly<Record<K, string>>;
  /** Every run inside the table, right to left, as one string. */
  readonly text: string;
  /** True when a run is a date or an amount, which only data lines have. */
  readonly hasValue: boolean;
}

/**
 * The table layout when this line is the header that names every column; undefined otherwise.
 * Text in a right-to-left table right-aligns to its column, so each column owns the right
 * edges from its header's right edge down to the next column's.
 */
export function findTableLayout<K extends string>(line: PdfLine, columns: readonly ColumnSpec<K>[]): TableLayout<K> | undefined {
  const phrases = splitPhrases(line.runs);
  const located: { readonly key: K; readonly phrase: PdfPhrase }[] = [];
  for (const column of columns) {
    const phrase = phrases.find((candidate) => matchesLabel(candidate.text, column));
    if (!phrase) {
      return undefined;
    }
    located.push({ key: column.key, phrase });
  }
  return toLayout(located.sort((right, left) => left.phrase.right - right.phrase.right));
}

/** Split a line into the layout's columns. Runs outside the table (page furniture) are dropped. */
export function toTableLine<K extends string>(line: PdfLine, layout: TableLayout<K>): TableLine<K> {
  const runs = line.runs.filter((run) => isInBand(run, layout));
  const cells = {} as Record<K, string>;
  for (const band of layout.bands) {
    cells[band.key] = joinRuns(runs.filter((run) => isInBand(run, band)));
  }
  return { cells, text: joinRuns(runs), hasValue: runs.some((run) => isValueText(run.text)) };
}

/** True when one of the line's phrases is exactly this title. */
export function isTitleLine(line: PdfLine, title: string): boolean {
  return splitPhrases(line.runs).some((phrase) => toComparableText(phrase.text) === title);
}

function matchesLabel(text: string, column: ColumnSpec<string>): boolean {
  const comparable = toComparableText(text);
  return comparable === column.label || (column.matchesPrefix === true && comparable.startsWith(`${column.label} `));
}

function toLayout<K extends string>(rightToLeft: readonly { readonly key: K; readonly phrase: PdfPhrase }[]): TableLayout<K> {
  const leftmost = rightToLeft.at(-1)?.phrase;
  const minRight = (leftmost?.left ?? 0) - LEFT_COLUMN_OVERHANG;
  const bands = rightToLeft.map(({ key, phrase }, index) => ({
    key,
    maxRight: phrase.right + ALIGNMENT_TOLERANCE,
    minRight: index + 1 < rightToLeft.length ? (rightToLeft[index + 1]?.phrase.right ?? 0) + ALIGNMENT_TOLERANCE : minRight,
  }));
  return { bands, minRight, maxRight: bands[0]?.maxRight ?? minRight };
}

function isInBand(run: PdfTextRun, band: { readonly minRight: number; readonly maxRight: number }): boolean {
  const right = runRight(run);
  return right > band.minRight && right <= band.maxRight;
}
