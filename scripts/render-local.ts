/**
 * Render a real export into samples/private/ (git-ignored) for a manual check:
 *   pnpm render:local samples/private/<export>.xlsx
 * Uses the private overrides in samples/private/category-overrides.json when that file exists
 * (or the file CATEGORY_OVERRIDES_FILE names). Prints paths and counts only, never contents.
 */
import {
  CategorySource,
  createReportModelFromXlsx,
  createSeedCategorizer,
  MapCategoryOverrides,
  parseCategoryOverrides,
} from '@statement/core';
import { renderReportHtml } from '@statement/report';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';

const OUTPUT_DIR = resolve(import.meta.dirname, '../samples/private');
const DEFAULT_OVERRIDES_FILE = resolve(OUTPUT_DIR, 'category-overrides.json');

function loadOverrides(): MapCategoryOverrides {
  const filePath = process.env['CATEGORY_OVERRIDES_FILE'] ?? DEFAULT_OVERRIDES_FILE;
  if (!existsSync(filePath)) {
    return new MapCategoryOverrides(new Map());
  }
  return parseCategoryOverrides(JSON.parse(readFileSync(filePath, 'utf8')));
}

const inputPath = process.argv[2];
if (!inputPath) {
  throw new Error('usage: pnpm render:local <export.xlsx>');
}

const overrides = loadOverrides();
const model = createReportModelFromXlsx(new Uint8Array(readFileSync(inputPath)), basename(inputPath), createSeedCategorizer(overrides));
mkdirSync(OUTPUT_DIR, { recursive: true });
const outputPath = resolve(OUTPUT_DIR, `statement-${model.statement.billingMonth}.html`);
writeFileSync(outputPath, renderReportHtml(model));

const transactions = model.categories.flatMap((category) => category.transactions);
const countBySource = (source: CategorySource) => transactions.filter((transaction) => transaction.categorySource === source).length;
console.log(`wrote ${outputPath}`);
console.log(
  `${transactions.length} charged: ${countBySource(CategorySource.Rule)} by rule, ${countBySource(CategorySource.Override)} by override ` +
    `(${overrides.size} loaded), ${countBySource(CategorySource.Fallback)} uncategorized; ${model.pending.transactions.length} pending`,
);
