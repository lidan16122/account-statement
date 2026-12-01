import { CategoryId } from '../enums/category-id.js';

/** A category's stable id and its Hebrew display name. */
export interface CategoryDefinition {
  readonly id: CategoryId;
  readonly name: string;
}

/** The nine categories in the fixed order the user chose; the report keeps this order every month. */
export const CATEGORY_CATALOG: readonly CategoryDefinition[] = [
  { id: CategoryId.Travel, name: 'טיסות ותיירות' },
  { id: CategoryId.Dining, name: 'מסעדות, קפה וברים' },
  { id: CategoryId.Fashion, name: 'אופנה' },
  { id: CategoryId.Grocery, name: 'מזון וצריכה' },
  { id: CategoryId.Transport, name: 'תחבורה ורכבים' },
  { id: CategoryId.Leisure, name: 'פנאי, בידור וספורט' },
  { id: CategoryId.Health, name: 'רפואה ובתי מרקחת' },
  { id: CategoryId.Books, name: 'ספרים ודפוס' },
  { id: CategoryId.Misc, name: 'שונות' },
];

/** The category that receives every merchant no layer could categorize. */
export const FALLBACK_CATEGORY_ID = CategoryId.Misc;

const CATEGORY_IDS: ReadonlySet<string> = new Set(CATEGORY_CATALOG.map((category) => category.id));

/** True when the text is one of the nine category ids. */
export function isCategoryId(value: string): value is CategoryId {
  return CATEGORY_IDS.has(value);
}
