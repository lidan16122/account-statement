/** An upload that passed the size, extension and signature checks: an xlsx or a pdf. Held in memory only. */
export interface UploadedStatement {
  readonly bytes: Uint8Array;
  /** The client's file name, reduced to a safe basename; kept in the model, never displayed. */
  readonly originalName: string;
}

/** The rendered report and the name the browser should save it under. */
export interface RenderedReport {
  readonly html: string;
  readonly fileName: string;
}
