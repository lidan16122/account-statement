import {
  FileDropzone,
  ReportResult,
  reportUploadText as text,
  UploadFeedback,
  UploadStatus,
  useReportUpload,
  useSaveReport,
  type ReportService,
} from '../features/report-upload/index.ts';

interface ReportPageProps {
  /** Injected in tests; the real service is the default. */
  readonly service?: ReportService;
}

/** The app's only page: pick a statement, see the report, download it. */
export function ReportPage({ service }: ReportPageProps) {
  const { state, uploadFile } = useReportUpload(service);
  const saveReport = useSaveReport();

  function handleFileSelected(file: File): void {
    void uploadFile(file);
  }

  return (
    <main className="page flex flex-column gap-4">
      <header className="flex flex-column gap-2">
        <h1 className="m-0">{text.pageTitle}</h1>
        <p className="m-0 text-color-secondary">{text.pageIntro}</p>
      </header>
      <FileDropzone isBusy={state.status === UploadStatus.Uploading} onFileSelected={handleFileSelected} />
      <UploadFeedback state={state} />
      {state.status === UploadStatus.Ready ? (
        <ReportResult
          report={state.report}
          onDownload={() => {
            saveReport(state.report);
          }}
        />
      ) : null}
    </main>
  );
}
