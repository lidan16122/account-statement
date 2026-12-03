import { CATEGORY_CATALOG } from '@statement/core';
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

  it('give every category its own light and dark color, and define no other category colors', () => {
    const css = readFileSync(new URL('report.css', PACKAGE_ASSETS_DIR), 'utf8');
    const definitions = [...css.matchAll(/--cat-([a-z]+): (#[0-9A-F]{6});/g)].map(([, id, color]) => ({ id, color }));
    const ids = CATEGORY_CATALOG.map((category) => category.id);
    const light = definitions.slice(0, ids.length);
    const dark = definitions.slice(ids.length);
    expect(light.map((definition) => definition.id)).toEqual(ids);
    expect(dark.map((definition) => definition.id)).toEqual(ids);
    expect(new Set(light.map((definition) => definition.color)).size).toBe(ids.length);
    expect(new Set(dark.map((definition) => definition.color)).size).toBe(ids.length);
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
