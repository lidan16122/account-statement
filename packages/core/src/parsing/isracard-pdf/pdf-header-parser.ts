import { Issuer } from '../../enums/currency.js';
import { UnknownFormatError } from '../../errors/statement-error.js';
import { parseAmountText } from '../../money/minor-units.js';
import { toComparableText } from '../../text/normalize-text.js';
import type { MinorUnits, StatementHeader } from '../../types/statement.types.js';
import { toYearMonth } from '../isracard/isracard-dates.js';
import { CREDIT_LIMIT_SCOPE, HEBREW_MONTHS } from '../isracard/isracard-labels.js';
import { HeaderPattern, PDF_CARD_NAME, RECIPIENT_LABEL } from './pdf-labels.js';
import { ALIGNMENT_TOLERANCE, joinRuns, runRight, splitPhrases, type PdfLine } from './pdf-lines.js';
import { toPdfIsoDate } from './pdf-values.js';

/** The header facts; the total comes from the sections, since the notice states no single total. */
export type PdfStatementHeader = Omit<StatementHeader, 'headerTotal'>;

/**
 * Read the header box and the address block on the first page. The billing month is the month
 * of the charge date. The limit used is turned into the limit remaining, as the xlsx states it.
 * The address under the holder's name is never read.
 */
export function parsePdfStatementHeader(lines: readonly PdfLine[]): PdfStatementHeader {
  const firstPage = lines.filter((line) => line.page === 0);
  const texts = firstPage.map((line) => joinRuns(line.runs));
  const chargeDate = findChargeDate(texts);
  const creditLimit = findAmount(texts, HeaderPattern.creditLimit);
  const creditUsed = findAmount(texts, HeaderPattern.creditUsed);
  return {
    issuer: Issuer.Isracard,
    cardName: PDF_CARD_NAME,
    last4: findLast4(texts),
    holder: findHolder(firstPage),
    billingMonth: toYearMonth(chargeDate.year, chargeDate.month),
    billingMonthLabel: `${HEBREW_MONTHS[chargeDate.month - 1] ?? ''} ${chargeDate.year}`,
    chargeDate: chargeDate.isoDate,
    isFinal: true,
    ...(creditLimit === undefined ? {} : { creditLimit, creditLimitScope: CREDIT_LIMIT_SCOPE }),
    ...(creditLimit === undefined || creditUsed === undefined ? {} : { creditRemaining: creditLimit - creditUsed }),
  };
}

interface ChargeDate {
  readonly isoDate: string;
  readonly year: number;
  readonly month: number;
}

function findChargeDate(texts: readonly string[]): ChargeDate {
  const groups = findGroups(texts, HeaderPattern.chargeDate);
  if (!groups) {
    throw new UnknownFormatError('charge date is missing');
  }
  const isoDate = toPdfIsoDate(groups['day'], groups['month'], groups['year']);
  const [year = '', month = ''] = isoDate.split('-');
  return { isoDate, year: Number(year), month: Number(month) };
}

function findLast4(texts: readonly string[]): string {
  const last4 = findGroups(texts, HeaderPattern.last4)?.['last4'];
  if (last4 === undefined) {
    throw new UnknownFormatError('card last digits are missing');
  }
  return last4;
}

/** The amount after a label; undefined when the label is absent, an error when its value is not an amount. */
function findAmount(texts: readonly string[], pattern: RegExp): MinorUnits | undefined {
  const groups = findGroups(texts, pattern);
  if (!groups) {
    return undefined;
  }
  const amount = parseAmountText(groups['amount'] ?? '');
  if (amount === undefined) {
    throw new UnknownFormatError('credit amount next to its label is not an amount');
  }
  return amount;
}

/** The phrase under "לכבוד" that right-aligns with it: the holder's name, never the address lines below. */
function findHolder(lines: readonly PdfLine[]): string {
  const labelIndex = lines.findIndex((line) => line.runs.some(isRecipientLabel));
  const label = lines[labelIndex]?.runs.find(isRecipientLabel);
  const nameLine = lines[labelIndex + 1];
  const name = label && nameLine ? splitPhrases(nameLine.runs).find((phrase) => Math.abs(phrase.right - runRight(label)) <= ALIGNMENT_TOLERANCE) : undefined;
  if (!name?.text) {
    throw new UnknownFormatError('card holder is missing');
  }
  return name.text;
}

function isRecipientLabel(run: { readonly text: string }): boolean {
  return toComparableText(run.text) === RECIPIENT_LABEL;
}

function findGroups(texts: readonly string[], pattern: RegExp): Readonly<Record<string, string>> | undefined {
  for (const text of texts) {
    const groups = pattern.exec(toComparableText(text))?.groups;
    if (groups) {
      return groups;
    }
  }
  return undefined;
}
