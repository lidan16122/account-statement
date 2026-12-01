import { readFileSync } from 'node:fs';
import type { ReportModel } from '@statement/core';

export const SKILL_ASSETS_DIR = new URL('../../../../.claude/skills/statement-report-design/assets/', import.meta.url);
export const PACKAGE_ASSETS_DIR = new URL('../../assets/', import.meta.url);

export function loadSampleModel(): ReportModel {
  return JSON.parse(readFileSync(new URL('sample-report.json', SKILL_ASSETS_DIR), 'utf8')) as ReportModel;
}

export function loadReferenceHtml(): string {
  return readFileSync(new URL('reference.html', SKILL_ASSETS_DIR), 'utf8');
}

/** The `<main>` element with markup-irrelevant differences removed, for comparing renderers. */
export function normalizedMain(html: string): string {
  const main = /<main[\s\S]*<\/main>/.exec(html)?.[0];
  if (main === undefined) {
    throw new Error('document has no <main>');
  }
  return main
    .replace(/>\s+</g, '><')
    .replace(/\s*\/>/g, '>')
    .replace(/<\/(?:rect|path)>/g, '')
    .replace(/ open=""/g, ' open')
    .trim();
}
