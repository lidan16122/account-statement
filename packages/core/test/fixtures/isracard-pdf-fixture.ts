/**
 * Layout of the anonymized PDF charge notice fixture: the structure of Bank Leumi's monthly
 * notice for an Isracard-operated card (header box, address block, an abroad section that breaks
 * across pages, a domestic section with a discount, a wrapped detail, a credit and a fee block,
 * a hidden 1pt text layer, margin furniture) with fake people, merchants and amounts. Text is
 * placed the way the notice draws it: one run per word, a Latin name as one run, positions in
 * points from the page's top-left corner with y at the baseline. Tests turn the runs into
 * PdfText directly; scripts/generate-fixture.ts draws the same layout into a real PDF.
 */
import type { PdfText } from '../../src/pdf/read-pdf-text.js';

/** One drawn run of text. */
export interface FixtureRun {
  readonly page: number;
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly width: number;
  readonly isBold: boolean;
}

/** Width of a text at a font size, in points. */
export type MeasureText = (text: string, size: number, isBold: boolean) => number;

/** Ways to break the fixture on purpose. */
export interface PdfFixtureOptions {
  /** Agorot added to the abroad section's total line. */
  readonly abroadTotalDelta?: number;
}

interface AbroadRow {
  readonly date: string;
  readonly type: string;
  readonly merchant: string;
  readonly city: string;
  readonly originalSymbol: string;
  readonly isSymbolAfterAmount: boolean;
  readonly original: number;
  readonly conversionDate: string;
  readonly rate: string;
  readonly fee: number;
  readonly charged: number;
}

interface DomesticRow {
  readonly date: string;
  readonly cardPresence: string;
  readonly merchant: string;
  readonly sector: string;
  readonly deal: number;
  readonly charged: number;
  /** The details text, one entry per drawn line: the row's own line, then the lines it wraps onto. */
  readonly details: readonly string[];
  readonly hasTrailingMinus?: boolean;
}

export const PDF_FIXTURE_PAGE_COUNT = 3;
export const PDF_FIXTURE_CHARGE_DATE = '2026-11-02';
export const PDF_FIXTURE_LAST4 = '1234';
export const PDF_FIXTURE_HOLDER = 'ישראל ישראלי';
export const PDF_FIXTURE_CREDIT_LIMIT = 2_000_000;
export const PDF_FIXTURE_CREDIT_USED = 543_210;

/** Rows 1-3 sit on page 1; row 3's fee line and rows 4-5 continue on page 2 under a repeated header. */
export const PDF_FIXTURE_ABROAD_ROWS: readonly AbroadRow[] = [
  { date: '05/10/26', type: 'א', merchant: 'AIRALO', city: 'TALLINN', originalSymbol: '$', isSymbolAfterAmount: false, original: 900, conversionDate: '06/10/26', rate: '3.6900', fee: 0, charged: 3321 },
  { date: '12/10/26', type: 'ק', merchant: 'BOOKING.COM HOTEL', city: 'AMSTERDAM', originalSymbol: '€', isSymbolAfterAmount: false, original: 12000, conversionDate: '13/10/26', rate: '3.8950', fee: 0, charged: 46740 },
  { date: '20/10/26', type: 'ק', merchant: 'STEAM PURCHASE', city: 'BELLEVUE', originalSymbol: '₪', isSymbolAfterAmount: true, original: 4500, conversionDate: '20/10/26', rate: '1.0000', fee: 0, charged: 4500 },
  { date: '25/10/26', type: 'ק', merchant: 'SPOTIFY', city: 'STOCKHOLM', originalSymbol: '$', isSymbolAfterAmount: false, original: 1199, conversionDate: '26/10/26', rate: '3.7000', fee: 89, charged: 4525 },
  { date: '28/10/26', type: 'ק', merchant: 'ZARA.COM', city: 'ARTEIXO', originalSymbol: '€', isSymbolAfterAmount: false, original: -2000, conversionDate: '29/10/26', rate: '3.9200', fee: 0, charged: -7840 },
];

const ABROAD_ROWS_ON_FIRST_PAGE = 3;

export const PDF_FIXTURE_DOMESTIC_ROWS: readonly DomesticRow[] = [
  { date: '01/10/26', cardPresence: 'תש.נייד', merchant: 'קפה ארומה דיזנגוף', sector: 'מזון ומשקאות', deal: 3850, charged: 3850, details: [] },
  { date: '03/10/26', cardPresence: 'לא הוצג', merchant: 'פרטנר תקשורת', sector: 'תקשורת', deal: 9900, charged: 9900, details: [] },
  { date: '05/10/26', cardPresence: 'ה.קבע', merchant: 'הוט מובייל', sector: 'תקשורת', deal: 5990, charged: 5990, details: [] },
  { date: '08/10/26', cardPresence: 'תש.נייד', merchant: 'אל על נתיבי אויר', sector: 'תעופה', deal: 184000, charged: 61334, details: ['תשלום 1 מתוך 3'] },
  { date: '10/10/26', cardPresence: 'תש.נייד', merchant: 'שופרסל דיל', sector: 'מזון', deal: 11240, charged: 11240, details: ['הנחה 11.24', '₪'] },
  { date: '12/10/26', cardPresence: 'לא הוצג', merchant: 'PAYBOX', sector: 'העברות', deal: 15000, charged: 15000, details: ['ל: דנה לוי'] },
  { date: '15/10/26', cardPresence: 'לא הוצג', merchant: 'זארה', sector: 'הלבשה', deal: -12990, charged: -12990, details: [], hasTrailingMinus: true },
  { date: '18/10/26', cardPresence: 'תש.נייד', merchant: 'סופר-פארם', sector: 'פארמה', deal: 8740, charged: 8740, details: [] },
];

export const PDF_FIXTURE_DISCOUNT = 1124;
export const PDF_FIXTURE_FEE = { merchant: 'עמלת רכישת מט"ח בארץ', net: 1000, vat: 180, total: 1180 } as const;

export const PDF_FIXTURE_ABROAD_TOTAL = sum(PDF_FIXTURE_ABROAD_ROWS.map((row) => row.charged));
export const PDF_FIXTURE_DOMESTIC_GROSS_TOTAL = sum(PDF_FIXTURE_DOMESTIC_ROWS.map((row) => row.charged)) + PDF_FIXTURE_FEE.total;
export const PDF_FIXTURE_DOMESTIC_NET_TOTAL = PDF_FIXTURE_DOMESTIC_GROSS_TOTAL - PDF_FIXTURE_DISCOUNT;
/** What the report must charge: the abroad total plus the domestic total after discounts. */
export const PDF_FIXTURE_TOTAL = PDF_FIXTURE_ABROAD_TOTAL + PDF_FIXTURE_DOMESTIC_NET_TOTAL;

const CHARGE_DATE_TEXT = '02/11/26';
const PAGE_RIGHT = 560;
const TITLE_SIZE = 10;
const TEXT_SIZE = 9;
const DATA_SIZE = 8;
const HEADER_SIZE = 7;
/** The notice repeats text at 1pt as a hidden layer; the parser must ignore it. */
const HIDDEN_SIZE = 1;
const WORD_GAP_EM = 0.25;
const SUB_LINE_STEP = 8;
/** The currency symbol sits this close to its amount (points). */
const SYMBOL_GAP = 1;
const ROW_STEP = 12;

/** Right edges of the abroad columns, as on the notice. */
const AbroadEdge = { date: 519, type: 482, merchant: 473, merchantLeft: 377, original: 371, settlement: 326, conversionDate: 283, rate: 240, fee: 215, charged: 176 } as const;
/** Right edges of the domestic columns, as on the notice. */
const DomesticEdge = { date: 519, cardPresence: 472, merchant: 437, sector: 350, deal: 299, charged: 256, details: 213 } as const;
const ADDRESS_RIGHT = 420;
const MARGIN_RIGHT = 53;

/** Lay the notice out with the given text measure. */
export function layoutIsracardPdfFixture(measure: MeasureText, options: PdfFixtureOptions = {}): FixtureRun[] {
  const layout = new FixtureLayout(measure);
  drawFirstPage(layout);
  drawAbroadRows(layout, 0, PDF_FIXTURE_ABROAD_ROWS.slice(0, ABROAD_ROWS_ON_FIRST_PAGE), 290);
  drawSecondPage(layout, options);
  drawThirdPage(layout);
  return layout.runs;
}

/** A width close enough for tests that build runs without drawing a PDF. */
export function approximateTextWidth(text: string, size: number): number {
  return text.length * size * 0.5;
}

/** The runs as the reader would return them. */
export function toPdfText(runs: readonly FixtureRun[]): PdfText {
  return {
    pages: Array.from({ length: PDF_FIXTURE_PAGE_COUNT }, (_, page) => ({
      runs: runs.filter((run) => run.page === page).map(({ text, x, y, width, size }) => ({ text, x, y, width, height: size })),
    })),
  };
}

/** The fixture as PdfText with approximate widths, for parser tests. */
export function buildPdfFixtureText(options: PdfFixtureOptions = {}): PdfText {
  return toPdfText(layoutIsracardPdfFixture(approximateTextWidth, options));
}

/** Agorot as the notice prints them: "1,234.56", with the minus before or after the number. */
export function formatPdfAmount(agorot: number, hasTrailingMinus = false): string {
  const magnitude = Math.abs(agorot);
  const cents = magnitude % 100;
  const shekels = ((magnitude - cents) / 100).toLocaleString('en-US');
  const text = `${shekels}.${String(cents).padStart(2, '0')}`;
  if (agorot >= 0) {
    return text;
  }
  return hasTrailingMinus ? `${text}-` : `-${text}`;
}

class FixtureLayout {
  readonly runs: FixtureRun[] = [];

  constructor(private readonly measure: MeasureText) {}

  /** A phrase whose first word ends at `right`, its words laid out right to left as Hebrew reads. */
  right(page: number, phrase: string, right: number, y: number, size: number, isBold = false): void {
    let edge = right;
    for (const word of phrase.split(' ')) {
      const width = this.measure(word, size, isBold);
      this.runs.push({ page, text: word, x: edge - width, y, size, width, isBold });
      edge -= width + WORD_GAP_EM * size;
    }
  }

  width(text: string, size: number): number {
    return this.measure(text, size, false);
  }

  /** One run starting at `left`, as the notice draws a Latin name. */
  left(page: number, text: string, left: number, y: number, size: number): void {
    this.runs.push({ page, text, x: left, y, size, width: this.measure(text, size, false), isBold: false });
  }
}

function drawFirstPage(layout: FixtureLayout): void {
  layout.right(0, `*${PDF_FIXTURE_LAST4}`, 554, 30, DATA_SIZE);
  layout.right(0, `פירוט החיובים לתאריך: ${CHARGE_DATE_TEXT}`, PAGE_RIGHT, 60, 12, true);
  layout.right(0, `לכרטיס שמסתיים בספרות: ${PDF_FIXTURE_LAST4}`, PAGE_RIGHT, 80, TEXT_SIZE);
  layout.right(0, 'מספר חשבון לעסקאות בש"ח: 12-345-678901', PAGE_RIGHT, 92, TEXT_SIZE);
  layout.right(0, `מסגרת לחשבון : ${formatPdfAmount(PDF_FIXTURE_CREDIT_LIMIT).replace('.00', '')} ₪ . בתוקף עד 12/28`, PAGE_RIGHT, 104, TEXT_SIZE);
  layout.right(0, `מסגרת מנוצלת: ${formatPdfAmount(PDF_FIXTURE_CREDIT_USED)} ₪`, PAGE_RIGHT, 116, TEXT_SIZE);
  layout.right(0, 'לכבוד', ADDRESS_RIGHT, 140, DATA_SIZE);
  layout.right(0, 'תאריך הפקה: 01/11/26', PAGE_RIGHT, 150, DATA_SIZE);
  layout.right(0, PDF_FIXTURE_HOLDER, ADDRESS_RIGHT, 150, DATA_SIZE);
  layout.right(0, 'רחוב הדוגמה 12', ADDRESS_RIGHT, 160, DATA_SIZE);
  layout.right(0, 'תל אביב 6100000', ADDRESS_RIGHT, 170, DATA_SIZE);
  layout.right(0, 'כרטיס אשראי לאומי המופעל על ידי ישראכרט', PAGE_RIGHT, 200, DATA_SIZE);
  drawAbroadHeader(layout, 0, 230);
  layout.right(0, 'פרסומת', MARGIN_RIGHT, 300, DATA_SIZE);
  layout.right(0, 'מבצע', MARGIN_RIGHT, 330, DATA_SIZE);
  layout.right(0, '1', 30, 820, DATA_SIZE);
}

function drawSecondPage(layout: FixtureLayout, options: PdfFixtureOptions): void {
  layout.right(1, `מספר חשבון: 12-345-678901 כרטיס שמסתיים בספרות: ${PDF_FIXTURE_LAST4}`, 524, 30, DATA_SIZE);
  layout.right(1, `*${PDF_FIXTURE_LAST4}`, 554, 30, DATA_SIZE);
  drawAbroadHeader(layout, 1, 60);
  const lastRowOnFirstPage = PDF_FIXTURE_ABROAD_ROWS[ABROAD_ROWS_ON_FIRST_PAGE - 1];
  if (lastRowOnFirstPage) {
    drawAbroadFeeLine(layout, 1, lastRowOnFirstPage, 118);
  }
  const afterRows = drawAbroadRows(layout, 1, PDF_FIXTURE_ABROAD_ROWS.slice(ABROAD_ROWS_ON_FIRST_PAGE), 134);
  drawTotalLine(layout, 1, afterRows, AbroadEdge.merchant, AbroadEdge.charged, PDF_FIXTURE_ABROAD_TOTAL + (options.abroadTotalDelta ?? 0));
  drawDomesticSection(layout, 1, afterRows + 30);
  layout.right(1, '2', 30, 820, DATA_SIZE);
}

function drawThirdPage(layout: FixtureLayout): void {
  layout.right(2, 'הודעות', PAGE_RIGHT, 60, TITLE_SIZE, true);
  layout.right(2, `החיוב יבוצע בחשבון הבנק בתאריך ${CHARGE_DATE_TEXT}`, PAGE_RIGHT, 80, TEXT_SIZE);
  layout.right(2, '3', 30, 820, DATA_SIZE);
}

function drawAbroadHeader(layout: FixtureLayout, page: number, titleY: number): void {
  layout.right(page, 'רכישות בחו"ל', PAGE_RIGHT, titleY, TITLE_SIZE, true);
  const y = titleY + 18;
  layout.right(page, 'תאריך', AbroadEdge.date, y, HEADER_SIZE);
  layout.right(page, 'סוג', 484, y, HIDDEN_SIZE);
  layout.right(page, 'שם בית העסק', AbroadEdge.merchant, y, HEADER_SIZE);
  layout.right(page, 'סכום מקורי', AbroadEdge.original, y, HEADER_SIZE);
  layout.right(page, 'סכום', AbroadEdge.settlement, y, HEADER_SIZE);
  layout.right(page, 'תאריך המרה', AbroadEdge.conversionDate, y, HEADER_SIZE);
  layout.right(page, 'שער', AbroadEdge.rate, y, HEADER_SIZE);
  layout.right(page, 'סכום עמלה', AbroadEdge.fee, y, HEADER_SIZE);
  layout.right(page, 'סכום החיוב ב-₪', AbroadEdge.charged, y, HEADER_SIZE);
  layout.right(page, 'העסקה', AbroadEdge.date, y + SUB_LINE_STEP, HEADER_SIZE);
  layout.right(page, 'העסקה', AbroadEdge.original, y + SUB_LINE_STEP, HEADER_SIZE);
  layout.right(page, 'במטבע', AbroadEdge.settlement, y + SUB_LINE_STEP, HEADER_SIZE);
  layout.right(page, 'החיוב', AbroadEdge.settlement, y + 2 * SUB_LINE_STEP, HEADER_SIZE);
  layout.right(page, 'נטו', AbroadEdge.fee, y + 2 * SUB_LINE_STEP, HEADER_SIZE);
  layout.right(page, 'במטבע המקור', AbroadEdge.original, y + 3 * SUB_LINE_STEP, HEADER_SIZE);
}

/** Each purchase line is followed by its city and its "**פ.עמלה" fee breakdown. Returns the y after the block. */
function drawAbroadRows(layout: FixtureLayout, page: number, rows: readonly AbroadRow[], startY: number): number {
  let y = startY;
  for (const row of rows) {
    drawAbroadRow(layout, page, row, y);
    layout.left(page, row.city, AbroadEdge.merchantLeft, y + SUB_LINE_STEP, DATA_SIZE);
    const isLastOnFirstPage = page === 0 && row === rows.at(-1);
    if (!isLastOnFirstPage) {
      drawAbroadFeeLine(layout, page, row, y + 2 * SUB_LINE_STEP);
    }
    y += 4 * SUB_LINE_STEP;
  }
  return y;
}

function drawAbroadRow(layout: FixtureLayout, page: number, row: AbroadRow, y: number): void {
  layout.right(page, row.date, AbroadEdge.date, y, DATA_SIZE);
  layout.right(page, row.type, AbroadEdge.type, y, DATA_SIZE);
  layout.left(page, row.merchant, AbroadEdge.merchantLeft, y, DATA_SIZE);
  const original = formatPdfAmount(row.original);
  const [right, left] = row.isSymbolAfterAmount ? [original, row.originalSymbol] : [row.originalSymbol, original];
  layout.right(page, right, AbroadEdge.original, y, DATA_SIZE);
  layout.right(page, left, AbroadEdge.original - layout.width(right, DATA_SIZE) - SYMBOL_GAP, y, DATA_SIZE);
  layout.right(page, original, AbroadEdge.settlement, y, DATA_SIZE);
  layout.right(page, row.conversionDate, AbroadEdge.conversionDate, y, DATA_SIZE);
  layout.right(page, row.rate, AbroadEdge.rate, y, DATA_SIZE);
  layout.right(page, formatPdfAmount(row.fee), AbroadEdge.fee, y, DATA_SIZE);
  layout.right(page, formatPdfAmount(row.charged), AbroadEdge.charged, y, DATA_SIZE);
}

function drawAbroadFeeLine(layout: FixtureLayout, page: number, row: AbroadRow, y: number): void {
  layout.right(page, `**פ.עמלה: עמלת המרה 3.00% ${formatPdfAmount(row.fee)}`, AbroadEdge.date, y, DATA_SIZE);
}

function drawTotalLine(layout: FixtureLayout, page: number, y: number, labelRight: number, amountRight: number, amount: number): void {
  const label = `סה"כ חיוב לתאריך ${CHARGE_DATE_TEXT}`;
  layout.right(page, label, labelRight, y, DATA_SIZE, true);
  layout.right(page, formatPdfAmount(amount), amountRight, y, DATA_SIZE, true);
  layout.right(page, `${label} ${formatPdfAmount(amount)}`, labelRight, y, HIDDEN_SIZE);
}

function drawDomesticSection(layout: FixtureLayout, page: number, titleY: number): void {
  layout.right(page, 'עסקות שחויבו / זוכו - בארץ', PAGE_RIGHT, titleY, TITLE_SIZE, true);
  const headerY = titleY + 18;
  drawDomesticHeader(layout, page, headerY);
  let y = headerY + 2 * SUB_LINE_STEP + SUB_LINE_STEP;
  for (const row of PDF_FIXTURE_DOMESTIC_ROWS) {
    y = drawDomesticRow(layout, page, row, y);
  }
  y = drawFeeBlock(layout, page, y);
  drawTotalLine(layout, page, y, DomesticEdge.merchant, DomesticEdge.charged, PDF_FIXTURE_DOMESTIC_GROSS_TOTAL);
  layout.right(page, `סה"כ הנחה ${formatPdfAmount(PDF_FIXTURE_DISCOUNT)} ₪`, DomesticEdge.details, y, DATA_SIZE);
  const netY = y + ROW_STEP;
  layout.right(page, `סה"כ חיוב בניכוי ההנחה לתאריך ${CHARGE_DATE_TEXT}`, DomesticEdge.merchant, netY, DATA_SIZE, true);
  layout.right(page, formatPdfAmount(PDF_FIXTURE_DOMESTIC_NET_TOTAL), DomesticEdge.charged, netY, DATA_SIZE, true);
}

function drawDomesticHeader(layout: FixtureLayout, page: number, y: number): void {
  layout.right(page, 'תאריך', DomesticEdge.date, y, HEADER_SIZE);
  layout.right(page, 'כרטיס', DomesticEdge.cardPresence, y, HEADER_SIZE);
  layout.right(page, 'שם בית עסק', DomesticEdge.merchant, y, HEADER_SIZE);
  layout.right(page, 'ענף', DomesticEdge.sector, y, HEADER_SIZE);
  layout.right(page, 'סכום', DomesticEdge.deal, y, HEADER_SIZE);
  layout.right(page, 'סכום החיוב', DomesticEdge.charged, y, HEADER_SIZE);
  layout.right(page, 'פירוט נוסף', DomesticEdge.details, y, HEADER_SIZE);
  const secondY = y + SUB_LINE_STEP;
  layout.right(page, 'עסקה', DomesticEdge.date, secondY, HEADER_SIZE);
  layout.right(page, 'בעסקה', DomesticEdge.cardPresence, secondY, HEADER_SIZE);
  layout.right(page, 'עסקה', DomesticEdge.deal, secondY, HEADER_SIZE);
  layout.right(page, 'בש"ח', DomesticEdge.charged, secondY, HEADER_SIZE);
}

/** Returns the y of the next row. */
function drawDomesticRow(layout: FixtureLayout, page: number, row: DomesticRow, y: number): number {
  layout.right(page, row.date, DomesticEdge.date, y, DATA_SIZE);
  layout.right(page, row.cardPresence, DomesticEdge.cardPresence, y, DATA_SIZE);
  layout.right(page, row.merchant, DomesticEdge.merchant, y, DATA_SIZE);
  layout.right(page, row.sector, DomesticEdge.sector, y, DATA_SIZE);
  layout.right(page, formatPdfAmount(row.deal, row.hasTrailingMinus), DomesticEdge.deal, y, DATA_SIZE);
  layout.right(page, formatPdfAmount(row.charged, row.hasTrailingMinus), DomesticEdge.charged, y, DATA_SIZE);
  row.details.forEach((line, index) => {
    layout.right(page, line, DomesticEdge.details, y + index * SUB_LINE_STEP, DATA_SIZE);
  });
  return y + ROW_STEP + Math.max(0, row.details.length - 1) * SUB_LINE_STEP;
}

/** The dateless fee block: its name and net amount, the VAT line, then its charged total. Returns the y after it. */
function drawFeeBlock(layout: FixtureLayout, page: number, y: number): number {
  layout.right(page, PDF_FIXTURE_FEE.merchant, DomesticEdge.merchant, y, DATA_SIZE);
  layout.right(page, `${formatPdfAmount(PDF_FIXTURE_FEE.net)} ₪`, DomesticEdge.details, y, DATA_SIZE);
  layout.right(page, `${formatPdfAmount(PDF_FIXTURE_FEE.vat)} ₪ מע"מ 18.00%`, DomesticEdge.details, y + SUB_LINE_STEP, DATA_SIZE);
  layout.right(page, formatPdfAmount(PDF_FIXTURE_FEE.total), DomesticEdge.charged, y + 2 * SUB_LINE_STEP, DATA_SIZE);
  layout.right(page, 'סה"כ כולל מע"מ', DomesticEdge.details, y + 2 * SUB_LINE_STEP, DATA_SIZE);
  return y + 2 * SUB_LINE_STEP + ROW_STEP;
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
