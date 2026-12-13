import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../services/api.error.ts';
import { FakeReportService, makeFile, SAMPLE_REPORT } from '../../../test/fakes.ts';
import { useReportUpload } from './useReportUpload.ts';

const SIX_MEGABYTES = 6 * 1024 * 1024;

describe('useReportUpload', () => {
  it('starts idle', () => {
    const { result } = renderHook(() => useReportUpload(new FakeReportService()));
    expect(result.current.state).toEqual({ status: 'idle' });
  });

  it('ends ready with the report after a successful upload', async () => {
    const service = new FakeReportService();
    const { result } = renderHook(() => useReportUpload(service));

    await act(() => result.current.uploadFile(makeFile('nov.xlsx')));

    expect(result.current.state).toEqual({ status: 'ready', fileName: 'nov.xlsx', report: SAMPLE_REPORT });
    expect(service.uploadedFiles).toHaveLength(1);
  });

  it('uploads a pdf statement like an xlsx one', async () => {
    const service = new FakeReportService();
    const { result } = renderHook(() => useReportUpload(service));

    await act(() => result.current.uploadFile(makeFile('charges-march.PDF')));

    expect(result.current.state).toMatchObject({ status: 'ready', fileName: 'charges-march.PDF' });
    expect(service.uploadedFiles).toHaveLength(1);
  });

  it('ends failed with the API error code', async () => {
    const service = new FakeReportService({ error: new ApiError(422, 'TOTALS_MISMATCH', 'no') });
    const { result } = renderHook(() => useReportUpload(service));

    await act(() => result.current.uploadFile(makeFile('nov.xlsx')));

    expect(result.current.state).toEqual({ status: 'failed', fileName: 'nov.xlsx', errorCode: 'TOTALS_MISMATCH' });
  });

  it('rejects a file that is neither xlsx nor pdf without calling the API', async () => {
    const service = new FakeReportService();
    const { result } = renderHook(() => useReportUpload(service));

    await act(() => result.current.uploadFile(makeFile('statement.csv')));

    expect(result.current.state).toMatchObject({ status: 'failed', errorCode: 'UNSUPPORTED_FILE' });
    expect(service.uploadedFiles).toHaveLength(0);
  });

  it('rejects a file over the size limit without calling the API', async () => {
    const service = new FakeReportService();
    const { result } = renderHook(() => useReportUpload(service));

    await act(() => result.current.uploadFile(makeFile('big.xlsx', SIX_MEGABYTES)));

    expect(result.current.state).toMatchObject({ status: 'failed', errorCode: 'FILE_TOO_LARGE' });
    expect(service.uploadedFiles).toHaveLength(0);
  });
});
