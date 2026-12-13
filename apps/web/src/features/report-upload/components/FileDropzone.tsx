import { Button } from 'primereact/button';
import { useRef, type ChangeEvent } from 'react';
import { STATEMENT_FILE_ACCEPT } from '../constants.ts';
import { useFileDrop } from '../hooks/useFileDrop.ts';
import { reportUploadText as text } from '../i18n.he.ts';

interface FileDropzoneProps {
  readonly isBusy: boolean;
  readonly onFileSelected: (file: File) => void;
}

/** Drop area plus a "choose file" button; hands the first chosen or dropped file to the parent. */
export function FileDropzone({ isBusy, onFileSelected }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { isDragOver, dropHandlers } = useFileDrop(onFileSelected, isBusy);

  function handleInputChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    // Clear the input so choosing the same file again still fires a change.
    event.target.value = '';
    if (file) {
      onFileSelected(file);
    }
  }

  return (
    <section
      className={`dropzone flex flex-column align-items-center gap-2 p-5 text-center${isDragOver ? ' dropzone--active' : ''}`}
      aria-label={text.dropzoneLabel}
      aria-busy={isBusy}
      {...dropHandlers}
    >
      <i className="pi pi-file dropzone__icon" aria-hidden="true" />
      <p className="text-xl font-medium m-0">{text.dropzoneTitle}</p>
      <p className="m-0 text-color-secondary">{text.dropzoneOr}</p>
      <Button type="button" label={text.chooseFile} icon="pi pi-upload" disabled={isBusy} onClick={() => inputRef.current?.click()} />
      <input
        ref={inputRef}
        type="file"
        accept={STATEMENT_FILE_ACCEPT}
        className="hidden"
        aria-label={text.fileInputLabel}
        disabled={isBusy}
        onChange={handleInputChange}
      />
      <p className="text-sm m-0 text-color-secondary">{text.dropzoneHint}</p>
    </section>
  );
}
