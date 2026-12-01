/**
 * The fixed text of the Isracard export (as delivered by Bank Leumi). The parser finds every
 * field by this text, never by row or column position. Labels are compared after bidi
 * controls are stripped, whitespace is collapsed and quotes are normalized to ASCII.
 */

export const SHEET_TITLE = 'פירוט עסקאות';

export const SectionTitle = {
  Pending: 'עסקאות שטרם נקלטו',
  Charged: 'עסקאות למועד חיוב',
} as const;

/** The merchant cell of a section's total row starts with this. */
export const TOTAL_ROW_PREFIX = 'סה"כ';

export const HOLDER_PREFIX = 'על שם ';
export const CREDIT_LIMIT_LABEL = 'מסגרת:';
export const CREDIT_REMAINING_LABEL = 'נותר לניצול:';
export const NOT_FINAL_MARKER = 'החיוב אינו סופי';

/** "<card name> - <last 4 digits>"; the card name itself may contain " - ". */
export const CARD_LINE_PATTERN = /^(?<cardName>.+) - (?<last4>\d{4})$/;

/** "לחיוב ב-02.12": day and month only; the year comes from the billing month. */
export const CHARGE_DATE_PATTERN = /^לחיוב ב-(?<day>\d{2})\.(?<month>\d{2})$/;

/** Billing month label such as "דצמבר 2026". */
export const HEBREW_MONTHS = [
  'ינואר',
  'פברואר',
  'מרץ',
  'אפריל',
  'מאי',
  'יוני',
  'יולי',
  'אוגוסט',
  'ספטמבר',
  'אוקטובר',
  'נובמבר',
  'דצמבר',
] as const;

export const ColumnLabel = {
  purchaseDate: 'תאריך רכישה',
  merchant: 'שם בית עסק',
  originalAmount: 'סכום עסקה',
  originalCurrency: 'מטבע עסקה',
  chargedAmount: 'סכום חיוב',
  chargeCurrency: 'מטבע חיוב',
  voucher: "מס' שובר",
  details: 'פירוט נוסף',
} as const;

export type ColumnKey = keyof typeof ColumnLabel;

export const PENDING_COLUMNS = ['purchaseDate', 'merchant', 'originalAmount', 'originalCurrency'] as const;

export const CHARGED_COLUMNS = [...PENDING_COLUMNS, 'chargedAmount', 'chargeCurrency', 'voucher', 'details'] as const;

/** Values seen in the "פירוט נוסף" cell. */
export const DetailLabel = {
  ForeignWebsite: 'אתר חו"ל',
  StandingOrder: 'הוראת קבע',
} as const;

/** "הנחה ₪20.00": a discount and its amount. */
export const DISCOUNT_PATTERN = /^הנחה\s*(?<amount>.+)$/;

/** "תשלום 2 מתוך 6": the second of six installments. */
export const INSTALLMENT_PATTERN = /^תשלום (?<number>\d+) מתוך (?<total>\d+)$/;

/** Who shares the credit limit; the export states it in a note under the header. */
export const CREDIT_LIMIT_SCOPE = 'כל כרטיסי ישראכרט בחשבון בבנק לאומי';
