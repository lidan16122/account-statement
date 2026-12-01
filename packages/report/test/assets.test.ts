import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PACKAGE_ASSETS_DIR, SKILL_ASSETS_DIR } from './helpers/skill-assets.js';

function filesIn(dir: URL): string[] {
  return readdirSync(dir).sort();
}

describe('report assets', () => {
  it('ship report.css exactly as the design skill defines it', () => {
    const packaged = readFileSync(new URL('report.css', PACKAGE_ASSETS_DIR));
    const skill = readFileSync(new URL('report.css', SKILL_ASSETS_DIR));
    expect(packaged.equals(skill)).toBe(true);
  });

  it('ship every font file exactly as the design skill provides it', () => {
    const packagedFonts = new URL('fonts/', PACKAGE_ASSETS_DIR);
    const skillFonts = new URL('fonts/', SKILL_ASSETS_DIR);
    expect(filesIn(packagedFonts)).toEqual(filesIn(skillFonts));
    for (const file of filesIn(skillFonts)) {
      expect(readFileSync(new URL(file, packagedFonts)).equals(readFileSync(new URL(file, skillFonts))), file).toBe(true);
    }
  });
});
