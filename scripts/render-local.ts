/**
 * Render a real statement file into samples/private/ (git-ignored) for a manual check:
 *   pnpm render:local samples/private/<export>.xlsx
 *   pnpm render:local samples/private/<charge-notice>.pdf
 * Categorizes with the same LLM and settings as the API, read from apps/api/.env (LLM_API_KEY at
 * least), so the merchant names go to the LLM exactly as an upload's would. Without the LLM there is
 * no report, as in the API. Prints paths and counts only, never contents.
 */
import { Categorizer, CategorySource, createReportModelFromFile } from '@statement/core';
import { renderReportHtml } from '@statement/report';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { createCategorySuggester } from '../apps/api/src/bll/services/category-suggester.factory.js';
import { loadLlmConfig } from '../apps/api/src/config/llm.config.js';

const OUTPUT_DIR = resolve(import.meta.dirname, '../samples/private');
const API_ENV_FILE = resolve(import.meta.dirname, '../apps/api/.env');

const inputPath = process.argv[2];
if (!inputPath) {
  throw new Error('usage: pnpm render:local <export.xlsx | charge-notice.pdf>');
}

// Variables already set in the shell win over the file, as with `node --env-file`.
if (existsSync(API_ENV_FILE)) {
  process.loadEnvFile(API_ENV_FILE);
}
const categorizer = new Categorizer(createCategorySuggester(loadLlmConfig(process.env)));
const model = await createReportModelFromFile(new Uint8Array(readFileSync(inputPath)), basename(inputPath), categorizer);
mkdirSync(OUTPUT_DIR, { recursive: true });
const outputPath = resolve(OUTPUT_DIR, `statement-${model.statement.billingMonth}.html`);
writeFileSync(outputPath, renderReportHtml(model));

const transactions = model.categories.flatMap((category) => category.transactions);
const countBySource = (source: CategorySource) => transactions.filter((transaction) => transaction.categorySource === source).length;
console.log(`wrote ${outputPath}`);
console.log(
  `${transactions.length} charged: ${countBySource(CategorySource.Llm)} categorized by the LLM, ` +
    `${countBySource(CategorySource.Fallback)} left for review; ${model.pending.transactions.length} pending`,
);
