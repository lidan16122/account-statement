/**
 * The file formats a statement can arrive in: Isracard's xlsx transactions export, or the
 * monthly charge notice PDF that Bank Leumi sends for an Isracard-operated card.
 */
export const StatementFormat = {
  Xlsx: 'xlsx',
  Pdf: 'pdf',
} as const;

export type StatementFormat = (typeof StatementFormat)[keyof typeof StatementFormat];
