import { UnknownFormatError } from '../../errors/statement-error.js';
import type { PdfText } from '../../pdf/read-pdf-text.js';
import { toComparableText } from '../../text/normalize-text.js';
import type { ParsedStatement } from '../../types/statement.types.js';
import { readAbroadSection } from './abroad-section.js';
import { readDomesticSection } from './domestic-section.js';
import { parsePdfStatementHeader } from './pdf-header-parser.js';
import { NOTICE_TITLE, OPERATOR_NAME } from './pdf-labels.js';
import { buildPdfLines, joinRuns, type PdfLine } from './pdf-lines.js';
import { assertDiscountsAddUp, assertSectionAddsUp } from './pdf-section-totals.js';

const ABROAD_SECTION_NAME = 'abroad';
const DOMESTIC_SECTION_NAME = 'domestic';

/**
 * Parse Bank Leumi's monthly charge notice for an Isracard-operated card into the same
 * statement the xlsx export gives. Rows have no voucher numbers, so ids follow the notice's
 * order; there is no pending section. The notice states a total per section and none for the
 * month, so each section is checked against its own total line here, and their sum is both the
 * header total and the charged total that verifyTotals checks later. Throws UnknownFormatError
 * when the layout is not recognized and TotalsMismatchError when a section does not add up.
 */
export function parseIsracardPdfStatement(text: PdfText): ParsedStatement {
  const lines = buildPdfLines(text);
  assertIsChargeNotice(lines);
  const header = parsePdfStatementHeader(lines);
  const abroad = readAbroadSection(lines);
  const domestic = readDomesticSection(lines, header.chargeDate);
  if (!abroad && !domestic) {
    throw new UnknownFormatError('notice has no transaction section');
  }
  if (abroad) {
    assertSectionAddsUp(abroad, ABROAD_SECTION_NAME);
  }
  if (domestic) {
    assertSectionAddsUp(domestic, DOMESTIC_SECTION_NAME);
    assertDiscountsAddUp(domestic);
  }
  const total = (abroad?.total ?? 0) + (domestic?.total ?? 0);
  return {
    header: { ...header, headerTotal: total },
    charged: [...(abroad?.transactions ?? []), ...(domestic?.transactions ?? [])],
    chargedSectionTotal: total,
    pending: [],
    pendingSectionTotal: 0,
  };
}

function assertIsChargeNotice(lines: readonly PdfLine[]): void {
  const texts = lines.map((line) => toComparableText(joinRuns(line.runs)));
  if (!texts.some((text) => text.includes(NOTICE_TITLE)) || !texts.some((text) => text.includes(OPERATOR_NAME))) {
    throw new UnknownFormatError('not an Isracard charge notice pdf');
  }
}
