/** The nine fixed spending categories, in the order the report shows them. */
export const CategoryId = {
  Travel: 'travel',
  Dining: 'dining',
  Fashion: 'fashion',
  Grocery: 'grocery',
  Transport: 'transport',
  Leisure: 'leisure',
  Health: 'health',
  Books: 'books',
  Misc: 'misc',
} as const;

export type CategoryId = (typeof CategoryId)[keyof typeof CategoryId];

/** Which categorization layer decided a transaction's category. */
export const CategorySource = {
  Override: 'override',
  Rule: 'rule',
  Issuer: 'issuer',
  Fallback: 'fallback',
} as const;

export type CategorySource = (typeof CategorySource)[keyof typeof CategorySource];
