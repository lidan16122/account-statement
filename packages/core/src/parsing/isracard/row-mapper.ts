import { UnknownFormatError } from '../../errors/statement-error.js';
import { toCurrencyCode } from '../../money/currency-text.js';
import { toMinorUnits } from '../../money/minor-units.js';
import type { ChargedTransaction, CurrencyCode, MinorUnits, PendingTransaction } from '../../types/statement.types.js';
import type { CellValue } from '../../xlsx/read-sheet-grid.js';
import { parseDetails } from './details-parser.js';
import { cellDisplayText } from './grid-cells.js';
import { parseShortDate } from './isracard-dates.js';
import type { CHARGED_COLUMNS, PENDING_COLUMNS } from './isracard-labels.js';

type Row = readonly CellValue[];
export type PendingColumns = Readonly<Record<(typeof PENDING_COLUMNS)[number], number>>;
export type ChargedColumns = Readonly<Record<(typeof CHARGED_COLUMNS)[number], number>>;

/** Map a pending-section row to a transaction. */
export function mapPendingRow(row: Row, columns: PendingColumns): PendingTransaction {
  return {
    purchaseDate: parseShortDate(cellDisplayText(row[columns.purchaseDate])),
    merchant: readMerchant(row[columns.merchant]),
    originalAmount: readAmount(row[columns.originalAmount]),
    originalCurrency: readCurrency(row[columns.originalCurrency]),
  };
}

/** Map a charged-section row to a transaction; a negative charged amount marks a refund. */
export function mapChargedRow(row: Row, columns: ChargedColumns): ChargedTransaction {
  const chargedAmount = readAmount(row[columns.chargedAmount]);
  return {
    ...mapPendingRow(row, columns),
    id: readVoucher(row[columns.voucher]),
    chargedAmount,
    chargeCurrency: readCurrency(row[columns.chargeCurrency]),
    isRefund: chargedAmount < 0,
    ...parseDetails(row[columns.details]),
  };
}

/** Read an amount cell, which the export stores as a number. */
export function readAmount(cell: CellValue | undefined): MinorUnits {
  if (typeof cell !== 'number') {
    throw new UnknownFormatError('amount cell is not a number');
  }
  return toMinorUnits(cell);
}

function readMerchant(cell: CellValue | undefined): string {
  const merchant = cellDisplayText(cell);
  if (merchant === '') {
    throw new UnknownFormatError('merchant name is empty');
  }
  return merchant;
}

function readCurrency(cell: CellValue | undefined): CurrencyCode {
  const currency = toCurrencyCode(cellDisplayText(cell));
  if (currency === undefined) {
    throw new UnknownFormatError('currency is not a known symbol or ISO code');
  }
  return currency;
}

function readVoucher(cell: CellValue | undefined): string {
  const voucher = cellDisplayText(cell);
  if (voucher === '') {
    throw new UnknownFormatError('voucher number is empty');
  }
  return voucher;
}
