import { TotalsMismatchError, type ReportModel } from '@statement/core';
import { renderToStaticMarkup } from 'react-dom/server';
import { ReportDocument } from './components/ReportDocument.js';
import { getInlineStylesheet } from './styles/inline-stylesheet.js';

const DOCTYPE = '<!doctype html>';

/**
 * Render a report model into one self-contained HTML document: no scripts, no external
 * references, fonts inlined. Refuses an unverified model, because a wrong report is worse than none.
 */
export function renderReportHtml(model: ReportModel): string {
  if (!model.totals.verified) {
    throw new TotalsMismatchError('report model is not verified');
  }
  return `${DOCTYPE}${renderToStaticMarkup(<ReportDocument model={model} stylesheet={getInlineStylesheet()} />)}`;
}
