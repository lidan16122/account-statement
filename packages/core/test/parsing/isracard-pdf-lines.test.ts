import { describe, expect, it } from 'vitest';
import { buildPdfLines, joinRuns, splitPhrases } from '../../src/parsing/isracard-pdf/pdf-lines.js';
import type { PdfTextRun } from '../../src/pdf/read-pdf-text.js';

function run(text: string, x: number, width: number, y = 100, height = 8): PdfTextRun {
  return { text, x, y, width, height };
}

describe('buildPdfLines', () => {
  it('groups runs on one baseline into a line, right to left, and drops the hidden 1pt layer', () => {
    const lines = buildPdfLines({
      pages: [{ runs: [run('עסקה', 300, 20, 101), run('הסתיימה', 330, 30), run('עסקה הסתיימה', 300, 10, 100, 1), run('שורה', 330, 20, 120)] }],
    });
    expect(lines.map((line) => ({ page: line.page, texts: line.runs.map((piece) => piece.text) }))).toEqual([
      { page: 0, texts: ['הסתיימה', 'עסקה'] },
      { page: 0, texts: ['שורה'] },
    ]);
  });

  it('numbers lines by page', () => {
    const lines = buildPdfLines({ pages: [{ runs: [run('א', 300, 5)] }, { runs: [run('ב', 300, 5)] }] });
    expect(lines.map((line) => line.page)).toEqual([0, 1]);
  });
});

describe('joinRuns', () => {
  it('joins pieces of one word without a space and separate words with one', () => {
    expect(joinRuns([run('סה', 320, 10), run('"', 316, 4), run('כ', 311, 5), run('חיוב', 290, 18)])).toBe('סה"כ חיוב');
  });

  it('reads a stretch of Latin words left to right inside a right-to-left line', () => {
    expect(joinRuns([run('תשלום', 400, 20), run('PRIME', 360, 30), run('AMAZON', 320, 38), run('חודשי', 290, 22)])).toBe(
      'תשלום AMAZON PRIME חודשי',
    );
  });
});

describe('splitPhrases', () => {
  it('splits a header line at gaps wider than a word space', () => {
    const phrases = splitPhrases([run('תאריך', 500, 19), run('שם', 462, 10), run('בית', 450, 10), run('עסק', 437, 11)]);
    expect(phrases).toEqual([
      { text: 'תאריך', left: 500, right: 519 },
      { text: 'שם בית עסק', left: 437, right: 472 },
    ]);
  });
});
