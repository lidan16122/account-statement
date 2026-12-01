import { describe, expect, it } from 'vitest';
import { ErrorCode } from '../../src/enums/error-code.js';
import { readSheetGrid } from '../../src/xlsx/read-sheet-grid.js';
import { hasZipSignature, sumDeclaredUncompressedBytes } from '../../src/xlsx/zip-archive.js';
import { expectStatementError, readFixtureBytes, SAMPLE_FIXTURE } from '../helpers/fixtures.js';

const SIXTY_MEGABYTES = 60 * 1024 * 1024;

/** A one-entry zip whose central directory claims `declaredSize` uncompressed bytes. */
function buildZipDeclaring(declaredSize: number): Uint8Array {
  const name = new TextEncoder().encode('a.xml');
  const local = new DataView(new ArrayBuffer(30 + name.length));
  local.setUint32(0, 0x04034b50, true);
  local.setUint16(26, name.length, true);
  new Uint8Array(local.buffer).set(name, 30);
  const central = new DataView(new ArrayBuffer(46 + name.length));
  central.setUint32(0, 0x02014b50, true);
  central.setUint32(24, declaredSize, true);
  central.setUint16(28, name.length, true);
  new Uint8Array(central.buffer).set(name, 46);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, 1, true);
  end.setUint16(10, 1, true);
  end.setUint32(12, central.byteLength, true);
  end.setUint32(16, local.byteLength, true);
  return new Uint8Array([...new Uint8Array(local.buffer), ...new Uint8Array(central.buffer), ...new Uint8Array(end.buffer)]);
}

describe('zip archive inspection', () => {
  it('recognizes the zip signature', () => {
    expect(hasZipSignature(readFixtureBytes(SAMPLE_FIXTURE))).toBe(true);
    expect(hasZipSignature(new TextEncoder().encode('date,merchant\n'))).toBe(false);
    expect(hasZipSignature(new Uint8Array([0x50, 0x4b]))).toBe(false);
  });

  it('sums the uncompressed sizes the central directory declares', () => {
    expect(sumDeclaredUncompressedBytes(buildZipDeclaring(SIXTY_MEGABYTES))).toBe(SIXTY_MEGABYTES);
    expect(sumDeclaredUncompressedBytes(new Uint8Array([0x50, 0x4b, 0x03, 0x04]))).toBeUndefined();
  });
});

describe('readSheetGrid', () => {
  it('reads the first worksheet as raw strings and numbers', () => {
    const grid = readSheetGrid(readFixtureBytes(SAMPLE_FIXTURE));
    expect(grid.sheetName).toBe('פירוט עסקאות');
    expect(grid.rows.flat()).toContain('עסקאות למועד חיוב');
    expect(grid.rows.flat()).toContain(613.34);
  });

  it('rejects bytes that are not a zip archive, such as a CSV renamed to xlsx', () => {
    expectStatementError(() => readSheetGrid(new TextEncoder().encode('date,merchant\n')), ErrorCode.UnsupportedFile);
  });

  it('rejects an archive whose declared contents exceed the expansion limit', () => {
    expectStatementError(() => readSheetGrid(buildZipDeclaring(SIXTY_MEGABYTES)), ErrorCode.UnsupportedFile);
  });

  it('rejects a zip signature followed by garbage', () => {
    expectStatementError(() => readSheetGrid(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3])), ErrorCode.UnsupportedFile);
  });
});
