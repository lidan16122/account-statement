import { readFileSync } from 'node:fs';

/** The stylesheet and fonts ship with this package, copied byte for byte from the design skill. */
const ASSETS_DIR = new URL('../../assets/', import.meta.url);
const STYLESHEET_FILE = 'report.css';
const FONT_URL_PATTERN = /url\("fonts\/(?<fileName>[a-z0-9-]+\.woff2)"\)/g;
const CSS_COMMENT_PATTERN = /\/\*[\s\S]*?\*\//g;
const BASE64 = 'base64';

let cachedStylesheet: string | undefined;

/**
 * report.css with every font inlined as a data URI, so the report makes no network request.
 * Comments are dropped because one of them quotes a font url() and the output must hold none.
 * Built once per process; the assets never change at runtime.
 */
export function getInlineStylesheet(): string {
  cachedStylesheet ??= buildInlineStylesheet();
  return cachedStylesheet;
}

function buildInlineStylesheet(): string {
  const css = readFileSync(new URL(STYLESHEET_FILE, ASSETS_DIR), 'utf8').replace(CSS_COMMENT_PATTERN, '');
  return css.replace(FONT_URL_PATTERN, (_match, fileName: string) => `url("data:font/woff2;base64,${readFontAsBase64(fileName)}")`);
}

function readFontAsBase64(fileName: string): string {
  return readFileSync(new URL(`fonts/${fileName}`, ASSETS_DIR)).toString(BASE64);
}
