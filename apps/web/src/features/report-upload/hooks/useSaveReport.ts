import { useCallback } from 'react';
import { HTML_MIME_TYPE } from '../constants.ts';
import type { GeneratedReport } from '../types/report.types.ts';

/** Give the browser time to start the download before the object URL is released. */
const REVOKE_DELAY_MS = 1000;

/** Returns a function that saves a report to the user's downloads under its file name. */
export function useSaveReport(): (report: GeneratedReport) => void {
  return useCallback((report: GeneratedReport) => {
    const url = URL.createObjectURL(new Blob([report.html], { type: HTML_MIME_TYPE }));
    const link = document.createElement('a');
    link.href = url;
    link.download = report.fileName;
    link.click();
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, REVOKE_DELAY_MS);
  }, []);
}
