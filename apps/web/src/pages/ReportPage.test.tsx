import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { uploadErrorText } from '../features/report-upload/i18n.he.ts';
import { ApiError, NETWORK_ERROR, type ApiErrorCode } from '../services/api.error.ts';
import { FakeReportService, makeFile, SAMPLE_REPORT } from '../test/fakes.ts';
import { ReportPage } from './ReportPage.tsx';

async function uploadThroughPicker(fileName: string): Promise<void> {
  await userEvent.upload(screen.getByLabelText('קובץ פירוט עסקאות'), makeFile(fileName));
}

describe('ReportPage', () => {
  it('shows the Hebrew page and the drop area', () => {
    render(<ReportPage service={new FakeReportService()} />);
    expect(screen.getByRole('heading', { level: 1, name: 'דוח חודשי מכרטיס האשראי' })).toBeInTheDocument();
    const dropzone = screen.getByRole('region', { name: 'העלאת קובץ פירוט עסקאות' });
    expect(within(dropzone).getByRole('button', { name: 'בחירת קובץ' })).toBeInTheDocument();
  });

  it('previews the report in a script-free sandboxed iframe and offers a download', async () => {
    render(<ReportPage service={new FakeReportService()} />);

    await uploadThroughPicker('nov.xlsx');

    const preview = await screen.findByTitle('תצוגה מקדימה של הדוח');
    expect(preview.tagName).toBe('IFRAME');
    expect(preview).toHaveAttribute('sandbox', '');
    expect(preview).toHaveAttribute('srcdoc', SAMPLE_REPORT.html);
    expect(screen.getByRole('button', { name: 'הורדת הדוח' })).toBeInTheDocument();
  });

  it.each<ApiErrorCode>([
    'FILE_TOO_LARGE',
    'UNSUPPORTED_FILE',
    'UNKNOWN_FORMAT',
    'TOTALS_MISMATCH',
    'CATEGORIZATION_UNAVAILABLE',
    'RATE_LIMITED',
    'INTERNAL_ERROR',
    NETWORK_ERROR,
  ])(
    'shows the Hebrew message for %s',
    async (code) => {
      render(<ReportPage service={new FakeReportService({ error: new ApiError(400, code, 'x') })} />);

      await uploadThroughPicker('nov.xlsx');

      expect(await screen.findByRole('alert')).toHaveTextContent(uploadErrorText[code]);
      expect(screen.queryByTitle('תצוגה מקדימה של הדוח')).not.toBeInTheDocument();
    },
  );

  it('tells the user at once when the file is neither xlsx nor pdf', async () => {
    const service = new FakeReportService();
    render(<ReportPage service={service} />);

    await userEvent.upload(screen.getByLabelText('קובץ פירוט עסקאות'), makeFile('statement.csv'), { applyAccept: false });

    expect(await screen.findByRole('alert')).toHaveTextContent('אפשר להעלות רק קובץ Excel בפורמט xlsx או קובץ PDF.');
    expect(service.uploadedFiles).toHaveLength(0);
  });
});
