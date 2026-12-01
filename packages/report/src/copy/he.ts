/**
 * Every piece of Hebrew text the report prints, exactly as the statement-report-design skill
 * specifies. Generated abbreviations use gershayim (״, U+05F4), not an ASCII quote.
 */
export const COPY = {
  titlePrefix: 'פירוט עסקאות, ',
  chargeOnPrefix: 'לחיוב ב-',
  notFinalSuffix: ' החיוב עדיין אינו סופי.',
  cardAriaLabelPrefix: 'סה״כ לחיוב ',
  heroAriaLabel: 'סיכום החודש',
  breakdownAriaLabel: 'סכום לפי קטגוריה',
  panMask: '•••• ',
  pendingTitle: 'עסקאות שטרם נקלטו',
  pendingNote: 'לא נכללות בסכום החיוב, והסכום עוד עשוי להשתנות.',
  emptyNotePrefix: 'ללא עסקאות החודש: ',
  emptyMonth: 'לא היו עסקאות לחיוב החודש.',
  listSeparator: ', ',
  sentenceEnd: '.',
  oneTransaction: 'עסקה אחת',
  transactionsSuffix: ' עסקאות',
  tags: {
    refund: 'זיכוי',
    installmentOf: ' מתוך ',
    installmentPrefix: 'תשלום ',
    installmentTotalPrefix: 'סה״כ עסקה ',
    originalAmountPrefix: 'במקור ',
    foreignWebsite: 'אתר חו״ל',
    standingOrder: 'הוראת קבע',
    discountPrefix: 'הנחה ',
    uncategorized: 'ללא סיווג',
  },
  footer: {
    verifiedMark: '✓',
    verifiedPrefix: 'סכום ',
    verifiedCountSuffix: ' העסקאות (',
    verifiedSuffix: ') תואם את סה״כ החיוב בקובץ המקורי.',
    creditLimitPrefix: 'מסגרת האשראי ',
    creditRemainingPrefix: ', נותרו לניצול ',
    creditScopePrefix: ' המסגרת משותפת ל',
    categorization: 'הקטגוריות נקבעו אוטומטית לפי שם בית העסק.',
  },
} as const;

/** "עסקה אחת" for one, otherwise "{n} עסקאות". */
export function formatTransactionCount(count: number): string {
  return count === 1 ? COPY.oneTransaction : `${count}${COPY.transactionsSuffix}`;
}
