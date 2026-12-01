/**
 * Rows of the anonymized Isracard fixture: the same layout as a real export (RTL header block
 * with bidi marks, a pending and a charged section, notes after the total) with fake
 * merchants and amounts. scripts/generate-fixture.ts writes these rows to xlsx; tests also
 * use them directly to build broken variants. Amounts are written here in agorot.
 */
import type { CellValue } from '../../src/xlsx/read-sheet-grid.js';

const RLE = '‫';
const PDF = '‬';
const RLM = '‏';
const LRM = '‎';
const SHEKEL = '₪';
const AGOROT_PER_SHEKEL = 100;

export interface FixtureChargedRow {
  readonly date: string;
  readonly merchant: string;
  readonly original: number;
  readonly originalSymbol: string;
  readonly charged: number;
  readonly voucher: string;
  readonly details: string | null;
}

export const FIXTURE_CHARGED_ROWS: readonly FixtureChargedRow[] = [
  { date: '30.10.26', merchant: 'קפה ארומה  דיזנגוף ', original: 3850, originalSymbol: SHEKEL, charged: 3850, voucher: '900100001', details: null },
  { date: '28.10.26', merchant: 'דמי כרטיס', original: 2000, originalSymbol: SHEKEL, charged: 0, voucher: '900100002', details: 'הנחה ₪20.00 ' },
  { date: '27.10.26', merchant: 'AIRALO                 ', original: 900, originalSymbol: '$', charged: 3321, voucher: '900100003', details: 'אתר חו"ל' },
  { date: '25.10.26', merchant: 'NETFLIX.COM', original: 5490, originalSymbol: SHEKEL, charged: 5490, voucher: '900100004', details: 'אתר חו"ל\nהוראת קבע' },
  { date: '24.10.26', merchant: 'שופרסל דיל', original: 11240, originalSymbol: SHEKEL, charged: 11240, voucher: '900100005', details: null },
  { date: '24.10.26', merchant: 'שופרסל דיל', original: 11240, originalSymbol: SHEKEL, charged: 11240, voucher: '900100006', details: null },
  { date: '22.10.26', merchant: 'ZARA', original: -12990, originalSymbol: SHEKEL, charged: -12990, voucher: '900100007', details: null },
  { date: '20.10.26', merchant: 'אל על נתיבי אויר', original: 184000, originalSymbol: SHEKEL, charged: 61334, voucher: '900100008', details: 'תשלום 1 מתוך 3' },
  { date: '18.10.26', merchant: 'סטודיו נועה', original: 18000, originalSymbol: SHEKEL, charged: 18000, voucher: '900100009', details: 'עסקה טלפונית' },
  { date: '15.10.26', merchant: 'פז חברת נפט בע"מ', original: 23015, originalSymbol: SHEKEL, charged: 23015, voucher: '900100010', details: null },
  { date: '14.10.26', merchant: 'פרטנר תקשורת', original: 9900, originalSymbol: SHEKEL, charged: 9900, voucher: '900100011', details: 'הוראת קבע' },
  { date: '12.10.26', merchant: `${RLM}סופר-פארם${LRM}`, original: 8740, originalSymbol: SHEKEL, charged: 8740, voucher: '900100012', details: null },
  { date: '10.10.26', merchant: 'העברה בBIT', original: 15000, originalSymbol: SHEKEL, charged: 15000, voucher: '900100013', details: null },
  { date: '08.10.26', merchant: 'צומת ספרים', original: 7990, originalSymbol: SHEKEL, charged: 7990, voucher: '900100014', details: null },
  { date: '05.10.26', merchant: 'פזגז שירותים', original: 4500, originalSymbol: SHEKEL, charged: 4500, voucher: '900100015', details: null },
];

export const FIXTURE_PENDING_ROW = { date: '31.10.26', merchant: 'שוק  העיר  ', original: 6400 } as const;

/** Sum of the charged column in agorot: the value both totals must state. */
export const FIXTURE_CHARGED_TOTAL = FIXTURE_CHARGED_ROWS.reduce((sum, row) => sum + row.charged, 0);

/** Ways to break the fixture on purpose. */
export interface FixtureOptions {
  /** Agorot added to the charged section's total row. */
  readonly sectionTotalDelta?: number;
  /** Agorot added to the header's "total to charge". */
  readonly headerTotalDelta?: number;
}

/** Build the worksheet rows. A blank row is an empty array. */
export function buildIsracardFixtureRows(options: FixtureOptions = {}): CellValue[][] {
  return [
    ...buildHeaderRows(FIXTURE_CHARGED_TOTAL + (options.headerTotalDelta ?? 0)),
    ...buildPendingRows(),
    [],
    [],
    ...buildChargedRows(FIXTURE_CHARGED_TOTAL + (options.sectionTotalDelta ?? 0)),
    [],
    [],
    ['הערה לדוגמה: נתונים בדויים לבדיקות בלבד. מסגרת, חיובים וזיכויים אינם אמיתיים.'],
    [],
    ['הערה נוספת לדוגמה\nשורה שנייה של הערה'],
  ];
}

function buildHeaderRows(headerTotal: number): CellValue[][] {
  return [
    [],
    ['פירוט עסקאות', null, 'נובמבר 2026'],
    [],
    [],
    [`${RLE}טיטניום - פרימיום${PDF} - 9876`, null, null, null, null, null, null, formatShekelText(headerTotal)],
    ['על שם ישראלה ישראלי', null, null, null, null, null, null, 'לחיוב ב-02.11'],
    [],
    ['מסגרת:', '₪ 15,000', 'נותר לניצול:', '₪ 9,876.54', null, null, null, `${RLE}*החיוב אינו סופי${PDF}`],
    [],
    ['מסגרת לדוגמה לכל הכרטיסים (נתון בדוי)'],
    [],
    [],
    [],
  ];
}

function buildPendingRows(): CellValue[][] {
  const { date, merchant, original } = FIXTURE_PENDING_ROW;
  return [
    ['עסקאות שטרם נקלטו'],
    ['תאריך רכישה', 'שם בית עסק', 'סכום עסקה', 'מטבע עסקה'],
    [date, merchant, toShekels(original), SHEKEL],
    [null, 'סה"כ עסקאות שטרם נקלטו לתאריך 01.11.26', toShekels(original), SHEKEL],
  ];
}

function buildChargedRows(sectionTotal: number): CellValue[][] {
  return [
    ['עסקאות למועד חיוב'],
    ['תאריך רכישה', 'שם בית עסק', 'סכום עסקה', 'מטבע עסקה', 'סכום חיוב', 'מטבע חיוב', "מס' שובר", 'פירוט נוסף'],
    ...FIXTURE_CHARGED_ROWS.map((row) => [
      row.date,
      row.merchant,
      toShekels(row.original),
      row.originalSymbol,
      toShekels(row.charged),
      SHEKEL,
      row.voucher,
      row.details,
    ]),
    [null, 'סה"כ חיוב לתאריך 02.11.26', null, null, toShekels(sectionTotal), SHEKEL],
  ];
}

function toShekels(agorot: number): number {
  return agorot / AGOROT_PER_SHEKEL;
}

function formatShekelText(agorot: number): string {
  const shekels = (agorot / AGOROT_PER_SHEKEL).toFixed(2);
  const [whole = '', fraction = ''] = shekels.split('.');
  return `${SHEKEL} ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${fraction}`;
}
