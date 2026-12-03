import type { CategoryId, CategorySource } from '../enums/category-id.js';
import { toMerchantKey } from './merchant-key.js';

/** The category chosen for one merchant, and where it came from. */
export interface CategoryAssignment {
  readonly categoryId: CategoryId;
  readonly categorySource: CategorySource;
  readonly merchantKey: string;
}

/** The categories of one upload's merchants, looked up by the merchant name as the statement writes it. */
export class CategoryAssignments {
  constructor(private readonly byMerchantKey: ReadonlyMap<string, CategoryAssignment>) {}

  /** The assignment of a merchant that was categorized; any other merchant is a programming error. */
  get(merchant: string): CategoryAssignment {
    const assignment = this.byMerchantKey.get(toMerchantKey(merchant));
    if (assignment === undefined) {
      throw new Error('merchant was not part of the categorized batch');
    }
    return assignment;
  }
}
