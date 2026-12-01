import type { ReportCategory, ReportModel } from '@statement/core';
import { COPY } from '../copy/he.js';
import { hasTransactions } from '../layout/report-layout.js';
import { Breakdown } from './Breakdown.js';
import { CardFace } from './CardFace.js';
import { CategoryGroup } from './CategoryGroup.js';
import { Masthead } from './Masthead.js';
import { PendingSection } from './PendingSection.js';
import { ReportFooter } from './ReportFooter.js';

interface ReportDocumentProps {
  readonly model: ReportModel;
  /** report.css with fonts inlined; trusted, built by this package from its own assets. */
  readonly stylesheet: string;
}

/** The whole report page. Every statement string goes through React's default HTML encoding. */
export function ReportDocument({ model, stylesheet }: ReportDocumentProps) {
  const isEmptyMonth = model.totals.transactionCount === 0;
  return (
    <html lang="he" dir="rtl">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light dark" />
        <title>{`${COPY.titlePrefix}${model.statement.billingMonthLabel}`}</title>
        <style dangerouslySetInnerHTML={{ __html: stylesheet }} />
      </head>
      <body>
        <main className="page">
          <Masthead model={model} />
          <section className="hero" aria-label={COPY.heroAriaLabel}>
            <CardFace model={model} />
            {isEmptyMonth ? null : <Breakdown categories={model.categories} />}
          </section>
          {isEmptyMonth ? <p className="empty-month">{COPY.emptyMonth}</p> : <CategoryGroups categories={model.categories} />}
          <PendingSection pending={model.pending} />
          <ReportFooter model={model} />
        </main>
      </body>
    </html>
  );
}

/** Groups for used categories in the fixed order, then one line naming the empty ones. */
function CategoryGroups({ categories }: { readonly categories: readonly ReportCategory[] }) {
  const emptyNames = categories.filter((category) => !hasTransactions(category)).map((category) => category.name);
  return (
    <>
      {categories.filter(hasTransactions).map((category) => (
        <CategoryGroup key={category.id} category={category} />
      ))}
      {emptyNames.length === 0 ? null : (
        <p className="empty-note">
          {COPY.emptyNotePrefix}
          {emptyNames.join(COPY.listSeparator)}
          {COPY.sentenceEnd}
        </p>
      )}
    </>
  );
}
