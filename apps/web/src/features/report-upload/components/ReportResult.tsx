import { Button } from 'primereact/button';
import { reportUploadText as text } from '../i18n.he.ts';
import type { GeneratedReport } from '../types/report.types.ts';

interface ReportResultProps {
  readonly report: GeneratedReport;
  readonly onDownload: () => void;
}

/**
 * The finished report: a download button and a preview. The iframe gets the HTML through
 * srcdoc with an empty sandbox, so the report runs no scripts and has no access to this page.
 */
export function ReportResult({ report, onDownload }: ReportResultProps) {
  return (
    <section className="flex flex-column gap-3">
      <div className="flex align-items-center justify-content-between flex-wrap gap-2">
        <span className="font-medium" dir="ltr">
          {report.fileName}
        </span>
        <Button type="button" label={text.download} icon="pi pi-download" onClick={onDownload} />
      </div>
      <iframe className="report-preview" title={text.previewTitle} srcDoc={report.html} sandbox="" />
    </section>
  );
}
