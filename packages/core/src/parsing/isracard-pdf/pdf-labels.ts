/**
 * The fixed text of the monthly charge notice ("פירוט החיובים") that Bank Leumi sends for an
 * Isracard-operated card. The parser finds every field by this text and every column by its
 * header, never by a fixed position. Labels are compared after bidi controls are stripped,
 * whitespace is collapsed and quotes are normalized to ASCII.
 */

/** Both must appear somewhere in a PDF for it to count as this notice. */
export const NOTICE_TITLE = 'פירוט החיובים לתאריך';
export const OPERATOR_NAME = 'ישראכרט';

export const SectionTitle = {
  Abroad: 'רכישות בחו"ל',
  Domestic: 'עסקות שחויבו / זוכו - בארץ',
} as const;

/** Header facts, each read from the line that carries its label. Dates are dd/MM/yy. */
export const HeaderPattern = {
  chargeDate: /פירוט החיובים לתאריך:\s*(?<day>\d{2})\/(?<month>\d{2})\/(?<year>\d{2})/,
  last4: /לכרטיס שמסתיים בספרות:\s*(?<last4>\d{4})/,
  creditLimit: /מסגרת לחשבון\s*:\s*(?<amount>[\d,]+(?:\.\d{2})?)\s*₪/,
  creditUsed: /מסגרת מנוצלת:\s*(?<amount>[\d,]+(?:\.\d{2})?)\s*₪/,
} as const;

/** The address block opens with this word; the holder's name is the line under it. */
export const RECIPIENT_LABEL = 'לכבוד';

/** The notice prints no card product name, so the report names the card the way the notice does. */
export const PDF_CARD_NAME = 'כרטיס אשראי לאומי';

/** A section ends at the line that starts with this, which holds the section's total. */
export const TOTAL_LINE_PREFIX = 'סה"כ חיוב';

/** The domestic section's second total line: its total after the club discounts. */
export const NET_TOTAL_LINE_PREFIX = 'סה"כ חיוב בניכוי ההנחה';

/** "סה"כ הנחה 12.45 ₪" on the domestic total line: the month's club discounts. */
export const DISCOUNT_TOTAL_PATTERN = /סה"כ הנחה\s*(?<amount>[\d,]+\.\d{2})\s*₪/;

/** "הנחה 12.45 ₪ מועדון הוט" in a row's details: a discount and its amount. */
export const DISCOUNT_DETAIL_PATTERN = /^הנחה\s*(?<amount>[\d,]+\.\d{2})\s*₪/;

/** The domestic "כרטיס בעסקה" value of a standing order (הוראת קבע). */
export const STANDING_ORDER_CARD_PRESENCE = 'ה.קבע';

/** A column, found by the text of the first line of its header. */
export interface ColumnSpec<K extends string> {
  readonly key: K;
  readonly label: string;
  /** Also match a header that continues past the label, as in "סכום החיוב ב-₪". */
  readonly matchesPrefix?: boolean;
}

/** Columns of "רכישות בחו"ל". The ones the parser does not read still bound their neighbours. */
export const ABROAD_COLUMNS = [
  { key: 'purchaseDate', label: 'תאריך' },
  { key: 'merchant', label: 'שם בית העסק' },
  { key: 'originalAmount', label: 'סכום מקורי' },
  { key: 'settlementAmount', label: 'סכום' },
  { key: 'conversionDate', label: 'תאריך המרה' },
  { key: 'conversionRate', label: 'שער' },
  { key: 'feeAmount', label: 'סכום עמלה' },
  { key: 'chargedAmount', label: 'סכום החיוב', matchesPrefix: true },
] as const satisfies readonly ColumnSpec<string>[];

export type AbroadColumn = (typeof ABROAD_COLUMNS)[number]['key'];

/** Columns of "עסקות שחויבו / זוכו - בארץ". */
export const DOMESTIC_COLUMNS = [
  { key: 'purchaseDate', label: 'תאריך' },
  { key: 'cardPresence', label: 'כרטיס' },
  { key: 'merchant', label: 'שם בית עסק' },
  { key: 'sector', label: 'ענף' },
  { key: 'originalAmount', label: 'סכום' },
  { key: 'chargedAmount', label: 'סכום החיוב' },
  { key: 'details', label: 'פירוט נוסף' },
] as const satisfies readonly ColumnSpec<string>[];

export type DomesticColumn = (typeof DOMESTIC_COLUMNS)[number]['key'];

/** Ids of rows without a voucher number: the section prefix and the row's place in it. */
export const TransactionIdPrefix = {
  Abroad: 'abroad',
  Domestic: 'domestic',
  Fee: 'fee',
} as const;
