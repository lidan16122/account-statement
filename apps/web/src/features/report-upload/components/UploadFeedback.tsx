import { Message } from 'primereact/message';
import { ProgressBar } from 'primereact/progressbar';
import { reportUploadText as text, uploadErrorText } from '../i18n.he.ts';
import { UploadStatus, type UploadState } from '../types/report.types.ts';

/** Progress while uploading, the Hebrew error message after a failure, nothing otherwise. */
export function UploadFeedback({ state }: { readonly state: UploadState }) {
  if (state.status === UploadStatus.Uploading) {
    return (
      <div className="flex flex-column gap-2" role="status">
        <ProgressBar mode="indeterminate" className="upload-progress" />
        <span className="text-color-secondary">{text.uploading}</span>
      </div>
    );
  }
  if (state.status === UploadStatus.Failed) {
    // PrimeReact's Message already renders role="alert", so screen readers announce it.
    return <Message severity="error" text={uploadErrorText[state.errorCode]} className="w-full justify-content-start" />;
  }
  return null;
}
