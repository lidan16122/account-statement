import { Inject, Injectable } from '@nestjs/common';
import { Categorizer, createReportModelFromXlsx } from '@statement/core';
import { renderReportHtml } from '@statement/report';
import { CATEGORIZER } from '../../models/constants.js';
import type { RenderedReport, UploadedXlsx } from '../../models/uploaded-xlsx.js';

const REPORT_FILE_PREFIX = 'statement-';
const REPORT_FILE_EXTENSION = '.html';

/** Turns an uploaded export into the HTML report. Nothing is stored; the bytes live only for this call. */
@Injectable()
export class ReportService {
  constructor(@Inject(CATEGORIZER) private readonly categorizer: Categorizer) {}

  /**
   * Parse, verify, categorize and render one statement. Throws core's StatementError for files
   * that are not readable, not recognized, or do not add up, and when the LLM cannot categorize
   * them. Parsing a ≤5 MB export takes milliseconds, so it runs inline rather than on a worker
   * thread; categorizing waits on the LLM, at most two attempts of its timeout per batch.
   */
  async createReport(upload: UploadedXlsx): Promise<RenderedReport> {
    const model = await createReportModelFromXlsx(upload.bytes, upload.originalName, this.categorizer);
    return {
      html: renderReportHtml(model),
      fileName: `${REPORT_FILE_PREFIX}${model.statement.billingMonth}${REPORT_FILE_EXTENSION}`,
    };
  }
}
