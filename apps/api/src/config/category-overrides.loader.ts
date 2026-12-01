import { MapCategoryOverrides, parseCategoryOverrides } from '@statement/core';
import { readFileSync } from 'node:fs';

/**
 * Load the private overrides file named by CATEGORY_OVERRIDES_FILE, or no overrides when unset.
 * Read once at startup. A missing or broken file stops the app, because ignoring it silently
 * would miscategorize every report without anyone noticing.
 */
export function loadCategoryOverrides(filePath: string | undefined): MapCategoryOverrides {
  if (filePath === undefined) {
    return new MapCategoryOverrides(new Map());
  }
  return parseCategoryOverrides(JSON.parse(readFileSync(filePath, 'utf8')));
}
