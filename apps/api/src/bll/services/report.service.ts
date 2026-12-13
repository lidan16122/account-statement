import { Inject, Injectable } from '@nestjs/common';
import { buildReportModel, Categorizer, readStatementFile } from '@statement/core';
import { renderReportHtml } from '@statement/report';
import { CATEGORIZER, PDF_TEXT_READER } from '../../models/constants.js';
import type { RenderedReport, UploadedStatement } from '../../models/uploaded-statement.js';
import type { PdfTextReader } from '../interfaces/pdf-text-reader.js';

const REPORT_FILE_PREFIX = 'statement-';
const REPORT_FILE_EXTENSION = '.html';

/** Turns an uploaded statement file into the HTML report. Nothing is stored; the bytes live only for this call. */
@Injectable()
export class ReportService {
  constructor(
    @Inject(CATEGORIZER) private readonly categorizer: Categorizer,
    @Inject(PDF_TEXT_READER) private readonly pdfTextReader: PdfTextReader,
  ) {}

  /**
   * Parse, verify, categorize and render one statement. Throws core's StatementError for files
   * that are not readable, not recognized, or do not add up, and when the LLM cannot categorize
   * them. An xlsx is parsed inline, since SheetJS reads a ≤5 MB export in milliseconds; a PDF's
   * text is read by the isolated reader, because pdf.js interprets the whole untrusted file.
   */
  async createReport(upload: UploadedStatement): Promise<RenderedReport> {
    const statement = await readStatementFile(upload.bytes, async (bytes) => await this.pdfTextReader.read(bytes));
    const model = await buildReportModel(statement, this.categorizer, upload.originalName);
    return {
      html: renderReportHtml(model),
      fileName: `${REPORT_FILE_PREFIX}${model.statement.billingMonth}${REPORT_FILE_EXTENSION}`,
    };
  }
}
