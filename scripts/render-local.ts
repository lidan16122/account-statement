/**
 * Render a real export into samples/private/ (git-ignored) for a manual check:
 *   pnpm render:local samples/private/<export>.xlsx
 * Prints the output path and counts only, never statement contents.
 */
import { createReportModelFromXlsx, createSeedCategorizer, CategorySource } from '@statement/core';
import { renderReportHtml } from '@statement/report';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';

const OUTPUT_DIR = resolve(import.meta.dirname, '../samples/private');

const inputPath = process.argv[2];
if (!inputPath) {
  throw new Error('usage: pnpm render:local <export.xlsx>');
}

const model = createReportModelFromXlsx(new Uint8Array(readFileSync(inputPath)), basename(inputPath), createSeedCategorizer());
mkdirSync(OUTPUT_DIR, { recursive: true });
const outputPath = resolve(OUTPUT_DIR, `statement-${model.statement.billingMonth}.html`);
writeFileSync(outputPath, renderReportHtml(model));

const transactions = model.categories.flatMap((category) => category.transactions);
const uncategorized = transactions.filter((transaction) => transaction.categorySource === CategorySource.Fallback).length;
console.log(`wrote ${outputPath}`);
console.log(`${transactions.length} charged, ${uncategorized} uncategorized, ${model.pending.transactions.length} pending`);
