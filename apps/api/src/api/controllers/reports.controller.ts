import { Controller, Header, HttpCode, HttpStatus, Post, StreamableFile, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MAX_UPLOAD_BYTES, REPORT_UPLOAD_FIELD } from '@statement/core';
import { ReportService } from '../../bll/services/report.service.js';
import { HTML_CONTENT_TYPE } from '../../models/constants.js';
import type { UploadedStatement } from '../../models/uploaded-statement.js';
import { StatementUploadPipe } from '../pipes/statement-upload.pipe.js';

/**
 * No `dest` or `storage`, so multer keeps the upload in memory and nothing touches disk.
 * It stops reading past the size limit and refuses extra files or fields.
 */
const UPLOAD_OPTIONS = {
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 0, parts: 1 },
};

/**
 * POST /api/reports: one statement file (the xlsx export or the PDF charge notice) in, one
 * self-contained HTML report out as a download.
 * Answers 200 rather than 201 because nothing is created or stored.
 */
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @UseInterceptors(FileInterceptor(REPORT_UPLOAD_FIELD, UPLOAD_OPTIONS))
  async createReport(@UploadedFile(StatementUploadPipe) upload: UploadedStatement): Promise<StreamableFile> {
    const report = await this.reports.createReport(upload);
    return new StreamableFile(Buffer.from(report.html, 'utf8'), {
      type: HTML_CONTENT_TYPE,
      disposition: `attachment; filename="${report.fileName}"`,
    });
  }
}
