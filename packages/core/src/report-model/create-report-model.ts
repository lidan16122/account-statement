import type { Categorizer } from '../categorize/categorizer.js';
import { parseIsracardStatement } from '../parsing/isracard/isracard-parser.js';
import type { ReportModel } from '../types/report-model.types.js';
import { readSheetGrid } from '../xlsx/read-sheet-grid.js';
import { buildReportModel } from './build-report-model.js';

/**
 * The whole pipeline from xlsx bytes to a verified report model: read the sheet, parse the
 * Isracard layout, check the totals, categorize. The API and the local render script share it.
 * Async because categorizing waits on the categorizer's LLM.
 */
export async function createReportModelFromXlsx(bytes: Uint8Array, sourceFileName: string, categorizer: Categorizer): Promise<ReportModel> {
  const statement = parseIsracardStatement(readSheetGrid(bytes));
  return await buildReportModel(statement, categorizer, sourceFileName);
}
