import { describe, expect, it } from 'vitest';
import { FakeHttpClient, makeFile } from '../../../test/fakes.ts';
import { createReportService } from './report.service.ts';

describe('report service', () => {
  it('posts the file in the "file" field and maps the response to a report', async () => {
    const http = new FakeHttpClient({ body: '<html></html>', headers: { 'content-disposition': 'attachment; filename="statement-2026-11.html"' } });
    const file = makeFile('nov.xlsx');

    const report = await createReportService(http).createReport(file);

    expect(http.lastPath).toBe('/api/reports');
    expect((http.lastForm?.get('file') as File | null)?.name).toBe('nov.xlsx');
    expect(report).toEqual({ html: '<html></html>', fileName: 'statement-2026-11.html' });
  });

  it('uses a fallback file name when the response does not name the file', async () => {
    const http = new FakeHttpClient({ body: '<html></html>', headers: {} });
    expect((await createReportService(http).createReport(makeFile('a.xlsx'))).fileName).toBe('statement.html');
  });
});
