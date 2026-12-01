/**
 * Write the anonymized Isracard fixtures used by the tests:
 *   packages/core/test/fixtures/isracard-sample.xlsx           totals add up
 *   packages/core/test/fixtures/isracard-totals-mismatch.xlsx  section total off by ₪1.00
 * Run with `pnpm fixture:generate`. The rows are fake; never put real statement data here.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { utils, write } from 'xlsx';
import { buildIsracardFixtureRows, type FixtureOptions } from '../packages/core/test/fixtures/isracard-fixture-rows.ts';

const SHEET_NAME = 'פירוט עסקאות';
const FIXTURE_DIR = new URL('../packages/core/test/fixtures/', import.meta.url);
/** Fixed document timestamp so regenerating does not change the committed bytes. */
const FIXED_CREATED_DATE = new Date(Date.UTC(2026, 10, 1));
const MISMATCH_DELTA_AGOROT = 100;

const FIXTURES: readonly { readonly fileName: string; readonly options: FixtureOptions }[] = [
  { fileName: 'isracard-sample.xlsx', options: {} },
  { fileName: 'isracard-totals-mismatch.xlsx', options: { sectionTotalDelta: MISMATCH_DELTA_AGOROT } },
];

function buildWorkbookBytes(options: FixtureOptions): Uint8Array {
  const sheet = utils.aoa_to_sheet(buildIsracardFixtureRows(options));
  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, sheet, SHEET_NAME);
  workbook.Workbook = { Views: [{ RTL: true }] };
  workbook.Props = { CreatedDate: FIXED_CREATED_DATE, ModifiedDate: FIXED_CREATED_DATE };
  return write(workbook, { type: 'buffer', bookType: 'xlsx', compression: true }) as Uint8Array;
}

for (const { fileName, options } of FIXTURES) {
  const target = new URL(fileName, FIXTURE_DIR);
  writeFileSync(target, buildWorkbookBytes(options));
  console.log(`wrote ${fileURLToPath(target)}`);
}
