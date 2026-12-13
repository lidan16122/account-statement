import { UnknownFormatError } from '../../errors/statement-error.js';
import { toComparableText } from '../../text/normalize-text.js';
import type { ChargedTransaction, MinorUnits } from '../../types/statement.types.js';
import { NET_TOTAL_LINE_PREFIX, SectionTitle, TOTAL_LINE_PREFIX, type ColumnSpec } from './pdf-labels.js';
import type { PdfLine } from './pdf-lines.js';
import { findTableLayout, isTitleLine, toTableLine, type TableLayout, type TableLine } from './pdf-table.js';

/** The lines of one section: its data lines, and the total line plus the net total line when there is one. */
export interface PdfSection<K extends string> {
  readonly rows: readonly TableLine<K>[];
  readonly totalLines: readonly [TableLine<K>, ...TableLine<K>[]];
}

/** A section's transactions and the total its total line states. */
export interface PdfSectionTotals {
  readonly transactions: readonly ChargedTransaction[];
  readonly total: MinorUnits;
}

/** Where the reader is inside a section. */
const ReadPhase = {
  /** Right after a header line: the header's own continuation lines carry no dates or amounts. */
  HeaderBlock: 'headerBlock',
  Body: 'body',
  /** On a new page, until the section's header repeats; everything above it is page furniture. */
  AwaitingHeader: 'awaitingHeader',
} as const;

type ReadPhase = (typeof ReadPhase)[keyof typeof ReadPhase];

interface ReadState<K extends string> {
  readonly page: number;
  readonly phase: ReadPhase;
  readonly layout: TableLayout<K>;
}

const SECTION_TITLES: readonly string[] = Object.values(SectionTitle);

/**
 * Read the section under `title`, across page breaks, up to its total line. Returns undefined
 * when the notice has no such section. Throws UnknownFormatError when the section has no
 * header naming every column, or ends without a total line.
 */
export function readPdfSection<K extends string>(lines: readonly PdfLine[], title: string, columns: readonly ColumnSpec<K>[]): PdfSection<K> | undefined {
  const titleIndex = lines.findIndex((line) => isTitleLine(line, title));
  if (titleIndex < 0) {
    return undefined;
  }
  const headerIndex = lines.findIndex((line, index) => index > titleIndex && findTableLayout(line, columns) !== undefined);
  const headerLine = lines[headerIndex];
  const layout = headerLine && findTableLayout(headerLine, columns);
  if (!headerLine || !layout) {
    throw new UnknownFormatError('section has no column header');
  }
  return readBody(lines, headerIndex + 1, columns, { page: headerLine.page, phase: ReadPhase.HeaderBlock, layout });
}

function readBody<K extends string>(lines: readonly PdfLine[], start: number, columns: readonly ColumnSpec<K>[], initial: ReadState<K>): PdfSection<K> {
  const rows: TableLine<K>[] = [];
  let state = initial;
  for (let index = start; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line) {
      break;
    }
    state = line.page === state.page ? state : { ...state, page: line.page, phase: ReadPhase.AwaitingHeader };
    if (state.phase === ReadPhase.AwaitingHeader) {
      state = resumeAtHeader(line, columns, state);
      continue;
    }
    const tableLine = toTableLine(line, state.layout);
    if (isTotalLine(tableLine)) {
      return { rows, totalLines: [tableLine, ...readNetTotalLine(lines[index + 1], line.page, state.layout)] };
    }
    assertNotAnotherSection(tableLine);
    if (state.phase === ReadPhase.HeaderBlock && !tableLine.hasValue) {
      continue;
    }
    state = { ...state, phase: ReadPhase.Body };
    if (tableLine.text !== '') {
      rows.push(tableLine);
    }
  }
  throw new UnknownFormatError('section has no total line');
}

/** On a page the section continues on, stay put until its header repeats, then read with that header's layout. */
function resumeAtHeader<K extends string>(line: PdfLine, columns: readonly ColumnSpec<K>[], state: ReadState<K>): ReadState<K> {
  const layout = findTableLayout(line, columns);
  return layout ? { page: line.page, phase: ReadPhase.HeaderBlock, layout } : state;
}

/** The line after the total line, when it is the net total after discounts on the same page. */
function readNetTotalLine<K extends string>(next: PdfLine | undefined, page: number, layout: TableLayout<K>): TableLine<K>[] {
  if (!next || next.page !== page) {
    return [];
  }
  const tableLine = toTableLine(next, layout);
  return toComparableText(tableLine.text).startsWith(NET_TOTAL_LINE_PREFIX) ? [tableLine] : [];
}

function isTotalLine(line: TableLine<string>): boolean {
  return toComparableText(line.text).startsWith(TOTAL_LINE_PREFIX);
}

function assertNotAnotherSection(line: TableLine<string>): void {
  if (SECTION_TITLES.includes(toComparableText(line.text))) {
    throw new UnknownFormatError('section ends without a total line');
  }
}
