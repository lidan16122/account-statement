import { ErrorCode } from '@statement/core/contracts';
import { NETWORK_ERROR, type ApiErrorCode } from '../../services/api.error.ts';
import { MAX_UPLOAD_MEGABYTES } from './constants.ts';

/** Every string the report-upload feature shows, in Hebrew. */
export const reportUploadText = {
  pageTitle: 'דוח חודשי מכרטיס האשראי',
  pageIntro:
    'העלו את קובץ פירוט העסקאות של ישראכרט (xlsx) או את פירוט החיובים החודשי (PDF), וקבלו דוח מסודר לפי קטגוריות, לצפייה ולהורדה. הקובץ לא נשמר בשום מקום.',
  dropzoneLabel: 'העלאת קובץ פירוט עסקאות',
  dropzoneTitle: 'גררו לכאן את קובץ הפירוט',
  dropzoneOr: 'או',
  chooseFile: 'בחירת קובץ',
  fileInputLabel: 'קובץ פירוט עסקאות',
  dropzoneHint: `קובץ xlsx או PDF אחד, עד ${MAX_UPLOAD_MEGABYTES}MB`,
  uploading: 'מכינים את הדוח…',
  download: 'הורדת הדוח',
  previewTitle: 'תצוגה מקדימה של הדוח',
} as const;

/** The message for each error code; the API's English message is never shown. */
export const uploadErrorText: Readonly<Record<ApiErrorCode, string>> = {
  [ErrorCode.FileTooLarge]: `הקובץ גדול מ-${MAX_UPLOAD_MEGABYTES}MB. בחרו קובץ קטן יותר.`,
  [ErrorCode.UnsupportedFile]: 'אפשר להעלות רק קובץ Excel בפורמט xlsx או קובץ PDF.',
  [ErrorCode.UnknownFormat]: 'הקובץ לא נראה כמו פירוט עסקאות של ישראכרט או פירוט חיובים חודשי. ודאו שהורדתם את הקובץ הנכון.',
  [ErrorCode.TotalsMismatch]: 'סכום העסקאות בקובץ לא תואם את סה״כ החיוב שבו, ולכן לא הופק דוח. נסו להוריד את הקובץ מחדש.',
  [ErrorCode.CategorizationUnavailable]: 'לא הצלחנו לסווג את העסקאות כרגע, ולכן לא הופק דוח. נסו שוב בעוד דקה.',
  [ErrorCode.RateLimited]: 'נשלחו יותר מדי קבצים בזמן קצר. נסו שוב בעוד דקה.',
  [ErrorCode.NotFound]: 'השירות לא נמצא. רעננו את הדף ונסו שוב.',
  [ErrorCode.InternalError]: 'משהו השתבש בהפקת הדוח. נסו שוב.',
  [NETWORK_ERROR]: 'אין חיבור לשרת. בדקו את החיבור לאינטרנט ונסו שוב.',
};
