import type { PdfText, PdfTextRun } from '../../pdf/read-pdf-text.js';
import { cleanText } from '../../text/normalize-text.js';

/** Text smaller than this (points) is invisible: the notice repeats its text at 1pt as a hidden layer. */
const MIN_VISIBLE_HEIGHT = 3;
/** Runs whose baselines are this close (points) sit on the same line. */
const SAME_LINE_TOLERANCE = 2;
/** A gap of at least this share of the font size is a space; pieces of one word touch or overlap. */
const WORD_GAP_EM = 0.08;
/** A gap wider than this (points) separates phrases, such as two column headers; words sit about 2pt apart. */
const PHRASE_GAP = 4;

/** A run in a left-to-right script: Latin letters and no Hebrew ones. */
const LATIN_LETTER = /[A-Za-z]/;
const HEBREW_LETTER = /[\u05D0-\u05EA]/;

/** Text right-aligns to its column header and its address block, give or take this much (points). */
export const ALIGNMENT_TOLERANCE = 3;

/** One visual line of a page. */
export interface PdfLine {
  /** Zero-based page index. */
  readonly page: number;
  readonly y: number;
  /** Right to left, the reading order of the Hebrew page. */
  readonly runs: readonly PdfTextRun[];
}

/** Runs that sit close together on a line, such as one column header. */
export interface PdfPhrase {
  readonly text: string;
  readonly left: number;
  readonly right: number;
}

/** Right edge of a run, in points from the page's left edge. */
export function runRight(run: PdfTextRun): number {
  return run.x + run.width;
}

/** Group every page's visible runs into lines, top to bottom, each line right to left. */
export function buildPdfLines(text: PdfText): PdfLine[] {
  return text.pages.flatMap((page, index) => groupIntoLines(index, page.runs.filter((run) => run.height >= MIN_VISIBLE_HEIGHT)));
}

/** The right-to-left runs as one string in reading order, with a space wherever the runs are a word apart. */
export function joinRuns(runs: readonly PdfTextRun[]): string {
  let text = '';
  let previous: PdfTextRun | undefined;
  for (const run of toReadingOrder(runs)) {
    text += previous && isWordGap(previous, run) ? ` ${run.text}` : run.text;
    previous = run;
  }
  return cleanText(text);
}

/** Split right-to-left runs into phrases wherever the gap between two runs is wider than a word space. */
export function splitPhrases(runs: readonly PdfTextRun[]): PdfPhrase[] {
  const groups: PdfTextRun[][] = [];
  for (const run of runs) {
    const group = groups.at(-1);
    const previous = group?.at(-1);
    if (group && previous && gapBetween(previous, run) <= PHRASE_GAP) {
      group.push(run);
    } else {
      groups.push([run]);
    }
  }
  return groups.map(toPhrase);
}

/**
 * Right to left is the reading order of Hebrew, but Latin words that follow each other read left
 * to right, so each stretch of Latin runs is turned around ("PRIME", "AMAZON" → "AMAZON", "PRIME").
 */
function toReadingOrder(runs: readonly PdfTextRun[]): PdfTextRun[] {
  const ordered: PdfTextRun[] = [];
  let latinStretch: PdfTextRun[] = [];
  for (const run of runs) {
    if (isLatin(run)) {
      latinStretch.unshift(run);
      continue;
    }
    ordered.push(...latinStretch, run);
    latinStretch = [];
  }
  return [...ordered, ...latinStretch];
}

function isLatin(run: PdfTextRun): boolean {
  return LATIN_LETTER.test(run.text) && !HEBREW_LETTER.test(run.text);
}

function groupIntoLines(page: number, runs: readonly PdfTextRun[]): PdfLine[] {
  const topToBottom = [...runs].sort((upper, lower) => upper.y - lower.y);
  const lines: { readonly page: number; readonly y: number; readonly runs: PdfTextRun[] }[] = [];
  for (const run of topToBottom) {
    const line = lines.at(-1);
    if (line && Math.abs(run.y - line.y) <= SAME_LINE_TOLERANCE) {
      line.runs.push(run);
    } else {
      lines.push({ page, y: run.y, runs: [run] });
    }
  }
  return lines.map((line) => ({ ...line, runs: line.runs.sort((right, left) => runRight(left) - runRight(right)) }));
}

/** Distance from the left edge of the run on the right to the right edge of the next run. */
function gapBetween(rightRun: PdfTextRun, leftRun: PdfTextRun): number {
  return rightRun.x - runRight(leftRun);
}

/** True when two runs, in either order, stand a word space apart rather than being pieces of one word. */
function isWordGap(first: PdfTextRun, second: PdfTextRun): boolean {
  const gap = Math.max(gapBetween(first, second), gapBetween(second, first));
  return gap >= WORD_GAP_EM * Math.max(first.height, second.height);
}

function toPhrase(runs: readonly PdfTextRun[]): PdfPhrase {
  return {
    text: joinRuns(runs),
    left: Math.min(...runs.map((run) => run.x)),
    right: Math.max(...runs.map(runRight)),
  };
}
