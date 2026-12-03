/**
 * The twenty fixed spending categories, in the order the report shows them. They follow MAX's
 * public category list (without MAX's own card products), so the names match a known scheme.
 */
export const CategoryId = {
  Travel: 'travel',
  Dining: 'dining',
  Fashion: 'fashion',
  Beauty: 'beauty',
  Grocery: 'grocery',
  Home: 'home',
  Electronics: 'electronics',
  Transport: 'transport',
  Energy: 'energy',
  Leisure: 'leisure',
  Health: 'health',
  Pets: 'pets',
  Books: 'books',
  Telecom: 'telecom',
  Insurance: 'insurance',
  Government: 'government',
  Transfers: 'transfers',
  Cash: 'cash',
  Forex: 'forex',
  Misc: 'misc',
} as const;

export type CategoryId = (typeof CategoryId)[keyof typeof CategoryId];

/** Where a transaction's category came from. */
export const CategorySource = {
  /** Chosen by the LLM from the category list. */
  Llm: 'llm',
  /** Reserved for a category the card issuer states in the export itself. */
  Issuer: 'issuer',
  /** The LLM could not place the merchant, so it sits in misc and the report marks it for review. */
  Fallback: 'fallback',
} as const;

export type CategorySource = (typeof CategorySource)[keyof typeof CategorySource];
