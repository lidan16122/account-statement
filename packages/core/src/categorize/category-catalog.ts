import { CategoryId } from '../enums/category-id.js';

/** A category's stable id and its Hebrew display name. */
export interface CategoryDefinition {
  readonly id: CategoryId;
  readonly name: string;
}

/**
 * The twenty categories in the fixed order the report keeps every month. The Hebrew names are
 * a snapshot of MAX's public category list (max.co.il), kept in the repo so nothing is fetched;
 * like all generated report text, they write abbreviations with gershayim (מט״ח).
 */
export const CATEGORY_CATALOG: readonly CategoryDefinition[] = [
  { id: CategoryId.Travel, name: 'טיסות ותיירות' },
  { id: CategoryId.Dining, name: 'מסעדות, קפה וברים' },
  { id: CategoryId.Fashion, name: 'אופנה' },
  { id: CategoryId.Beauty, name: 'קוסמטיקה וטיפוח' },
  { id: CategoryId.Grocery, name: 'מזון וצריכה' },
  { id: CategoryId.Home, name: 'עיצוב הבית' },
  { id: CategoryId.Electronics, name: 'חשמל ומחשבים' },
  { id: CategoryId.Transport, name: 'תחבורה ורכבים' },
  { id: CategoryId.Energy, name: 'דלק, חשמל וגז' },
  { id: CategoryId.Leisure, name: 'פנאי, בידור וספורט' },
  { id: CategoryId.Health, name: 'רפואה ובתי מרקחת' },
  { id: CategoryId.Pets, name: 'חיות מחמד' },
  { id: CategoryId.Books, name: 'ספרים ודפוס' },
  { id: CategoryId.Telecom, name: 'שירותי תקשורת' },
  { id: CategoryId.Insurance, name: 'ביטוח' },
  { id: CategoryId.Government, name: 'עירייה וממשלה' },
  { id: CategoryId.Transfers, name: 'העברת כספים' },
  { id: CategoryId.Cash, name: 'משיכת מזומן' },
  { id: CategoryId.Forex, name: 'מט״ח' },
  { id: CategoryId.Misc, name: 'שונות' },
];

/** The category of every merchant the LLM could not place; the report marks those rows for review. */
export const FALLBACK_CATEGORY_ID = CategoryId.Misc;

const CATEGORY_IDS: ReadonlySet<string> = new Set(CATEGORY_CATALOG.map((category) => category.id));

/** True when the text is one of the twenty category ids. */
export function isCategoryId(value: string): value is CategoryId {
  return CATEGORY_IDS.has(value);
}
