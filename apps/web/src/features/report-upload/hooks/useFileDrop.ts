import { useState, type DragEvent } from 'react';

/** Drag-and-drop handlers for a drop area and whether a file is being dragged over it. */
export function useFileDrop(onFileDropped: (file: File) => void, isDisabled: boolean) {
  const [isDragOver, setIsDragOver] = useState(false);

  function handleDragOver(event: DragEvent<HTMLElement>): void {
    event.preventDefault();
    setIsDragOver(!isDisabled);
  }

  function handleDragLeave(): void {
    setIsDragOver(false);
  }

  function handleDrop(event: DragEvent<HTMLElement>): void {
    event.preventDefault();
    setIsDragOver(false);
    const file = event.dataTransfer.files[0];
    if (file && !isDisabled) {
      onFileDropped(file);
    }
  }

  return { isDragOver, dropHandlers: { onDragOver: handleDragOver, onDragLeave: handleDragLeave, onDrop: handleDrop } };
}
