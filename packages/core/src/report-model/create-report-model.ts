import type { Categorizer } from '../categorize/categorizer.js';
import { readStatementFile } from '../statement-file/read-statement-file.js';
import type { ReportModel } from '../types/report-model.types.js';
import { buildReportModel } from './build-report-model.js';

/**
 * The whole pipeline from a statement file (xlsx or pdf) to a verified report model: parse the
 * file, check the totals, categorize. The local render script uses it; the API runs the same
 * steps but reads PDFs in an isolated worker. Async because categorizing waits on the LLM.
 */
export async function createReportModelFromFile(bytes: Uint8Array, sourceFileName: string, categorizer: Categorizer): Promise<ReportModel> {
  return await buildReportModel(await readStatementFile(bytes), categorizer, sourceFileName);
}
