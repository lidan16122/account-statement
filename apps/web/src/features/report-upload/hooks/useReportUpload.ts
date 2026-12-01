import { useCallback, useEffect, useRef, useState } from 'react';
import { toApiError } from '../../../services/api.error.ts';
import { reportService, type ReportService } from '../services/report.service.ts';
import { UploadStatus, type UploadState } from '../types/report.types.ts';
import { findUploadProblem } from '../utils/upload-checks.ts';

const IDLE: UploadState = { status: UploadStatus.Idle };

/**
 * Owns one upload at a time: checks the file, sends it, and exposes the resulting state.
 * A new upload or unmounting aborts the one in flight, and late results are ignored.
 */
export function useReportUpload(service: ReportService = reportService) {
  const [state, setState] = useState<UploadState>(IDLE);
  const inFlight = useRef<AbortController | null>(null);

  useEffect(() => () => inFlight.current?.abort(), []);

  const uploadFile = useCallback(
    async (file: File) => {
      inFlight.current?.abort();
      const problem = findUploadProblem(file);
      if (problem) {
        setState({ status: UploadStatus.Failed, fileName: file.name, errorCode: problem });
        return;
      }
      const controller = new AbortController();
      inFlight.current = controller;
      setState({ status: UploadStatus.Uploading, fileName: file.name });
      try {
        const report = await service.createReport(file, controller.signal);
        if (!controller.signal.aborted) {
          setState({ status: UploadStatus.Ready, fileName: file.name, report });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setState({ status: UploadStatus.Failed, fileName: file.name, errorCode: toApiError(error).code });
        }
      }
    },
    [service],
  );

  return { state, uploadFile };
}
