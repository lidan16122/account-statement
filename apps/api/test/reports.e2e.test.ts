import 'reflect-metadata';
import type { LoggerService } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { MAX_UPLOAD_BYTES } from '@statement/core';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { utils, write } from 'xlsx';
import { FIXTURE_CHARGED_ROWS, FIXTURE_PENDING_ROW } from '../../../packages/core/test/fixtures/isracard-fixture-rows.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { loadAppConfig, type AppConfig } from '../src/config/app.config.js';
import { loadCategoryOverrides } from '../src/config/category-overrides.loader.js';

const FIXTURES_DIR = new URL('../../../packages/core/test/fixtures/', import.meta.url);
const ENDPOINT = '/api/reports';

function readFixture(fileName: string): Buffer {
  return readFileSync(new URL(fileName, FIXTURES_DIR));
}

/** Records every log line so the test can prove no statement data reaches the logs. */
class RecordingLogger implements LoggerService {
  readonly lines: string[] = [];
  log(...parts: unknown[]): void {
    this.record(parts);
  }
  error(...parts: unknown[]): void {
    this.record(parts);
  }
  warn(...parts: unknown[]): void {
    this.record(parts);
  }
  debug(...parts: unknown[]): void {
    this.record(parts);
  }
  verbose(...parts: unknown[]): void {
    this.record(parts);
  }
  fatal(...parts: unknown[]): void {
    this.record(parts);
  }
  private record(parts: unknown[]): void {
    this.lines.push(parts.map(String).join(' '));
  }
}

async function createApp(logger: LoggerService, overrides: Partial<AppConfig> = {}): Promise<NestExpressApplication> {
  const config = { ...loadAppConfig({}), ...overrides };
  const moduleRef = await Test.createTestingModule({ imports: [AppModule.register(config)] })
    .setLogger(logger)
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ logger });
  configureApp(app, config);
  await app.init();
  return app;
}

function buildForeignWorkbook(): Buffer {
  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, utils.aoa_to_sheet([['Date', 'Description', 'Amount'], ['2026-10-01', 'Coffee', 12]]), 'Sheet1');
  return write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

describe('POST /api/reports', () => {
  const logger = new RecordingLogger();
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createApp(logger, { rateLimitPerWindow: 100 });
  });

  afterAll(async () => {
    await app.close();
  });

  it('turns the fixture xlsx into a downloadable, self-contained HTML report', async () => {
    const response = await request(app.getHttpServer()).post(ENDPOINT).attach('file', readFixture('isracard-sample.xlsx'), 'isracard-sample.xlsx');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('text/html; charset=utf-8');
    expect(response.headers['content-disposition']).toBe('attachment; filename="statement-2026-11.html"');
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.text.startsWith('<!doctype html><html lang="he" dir="rtl">')).toBe(true);
    expect(response.text).toContain('<span class="name">קפה ארומה דיזנגוף</span>');
    expect(response.text).toContain('פז חברת נפט בע&quot;מ');
    expect(response.text).toContain('<span class="total"><bdi class="num">₪1,706.30</bdi></span>');
    expect(response.text).not.toMatch(/https?:\/\//);
  });

  it('sends a restrictive content security policy and nosniff', async () => {
    const response = await request(app.getHttpServer()).post(ENDPOINT).attach('file', readFixture('isracard-sample.xlsx'), 'a.xlsx');
    expect(response.headers['content-security-policy']).toContain("default-src 'none'");
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });

  it.each([
    ['a file whose totals do not add up', readFixture('isracard-totals-mismatch.xlsx'), 'm.xlsx', 422, 'TOTALS_MISMATCH'],
    ['an xlsx that is not an Isracard export', buildForeignWorkbook(), 'other.xlsx', 422, 'UNKNOWN_FORMAT'],
    ['a CSV renamed to .xlsx', Buffer.from('date,merchant,amount\n'), 'fake.xlsx', 415, 'UNSUPPORTED_FILE'],
    ['a real xlsx with the wrong extension', readFixture('isracard-sample.xlsx'), 'statement.xls', 415, 'UNSUPPORTED_FILE'],
    ['a file over 5 MB', Buffer.alloc(MAX_UPLOAD_BYTES + 1), 'big.xlsx', 413, 'FILE_TOO_LARGE'],
  ])('rejects %s', async (_case, bytes, fileName, status, code) => {
    const response = await request(app.getHttpServer()).post(ENDPOINT).attach('file', bytes, fileName);
    expect(response.status).toBe(status);
    expect(response.body).toEqual({ status, code, message: expect.any(String) });
  });

  it('rejects a request without a file', async () => {
    const response = await request(app.getHttpServer()).post(ENDPOINT);
    expect(response.body).toMatchObject({ status: 415, code: 'UNSUPPORTED_FILE' });
  });

  it('rejects a file sent under another field name', async () => {
    const response = await request(app.getHttpServer()).post(ENDPOINT).attach('upload', readFixture('isracard-sample.xlsx'), 'a.xlsx');
    expect(response.body).toMatchObject({ code: 'UNSUPPORTED_FILE' });
  });

  it('answers unknown routes with NOT_FOUND', async () => {
    const response = await request(app.getHttpServer()).get('/api/nothing');
    expect(response.body).toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });

  it('never logs merchant names, the holder or amounts', () => {
    const logs = logger.lines.join('\n');
    expect(logs).toContain('POST /api/reports 200');
    const secrets = [
      ...FIXTURE_CHARGED_ROWS.map((row) => row.merchant.trim().replace(/\s+/g, ' ')),
      FIXTURE_PENDING_ROW.merchant.trim().replace(/\s+/g, ' '),
      'ישראלה ישראלי',
      'טיטניום',
      '1,706.30',
      '170630',
      '1706.3',
    ];
    for (const secret of secrets) {
      expect(logs, secret).not.toContain(secret);
    }
  });
});

describe('rate limiting', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createApp(new RecordingLogger(), { rateLimitPerWindow: 2 });
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers RATE_LIMITED once a client exceeds the limit', async () => {
    const send = () => request(app.getHttpServer()).post(ENDPOINT).attach('file', readFixture('isracard-sample.xlsx'), 'a.xlsx');
    expect((await send()).status).toBe(200);
    expect((await send()).status).toBe(200);
    const limited = await send();
    expect(limited.status).toBe(429);
    expect(limited.body).toMatchObject({ code: 'RATE_LIMITED' });
  });
});

describe('category overrides file', () => {
  const logger = new RecordingLogger();
  const overridesDir = mkdtempSync(join(tmpdir(), 'statement-overrides-'));
  const overridesFile = join(overridesDir, 'category-overrides.json');
  let app: NestExpressApplication;

  beforeAll(async () => {
    writeFileSync(overridesFile, JSON.stringify({ version: 1, overrides: { 'סטודיו נועה': 'leisure' } }));
    app = await createApp(logger, { categoryOverridesFile: overridesFile });
  });

  afterAll(async () => {
    await app.close();
    rmSync(overridesDir, { recursive: true, force: true });
  });

  it('moves a merchant no rule knows into the category the overrides file gives it', async () => {
    const response = await request(app.getHttpServer()).post(ENDPOINT).attach('file', readFixture('isracard-sample.xlsx'), 'a.xlsx');
    const leisureGroup = /<section class="group" id="cat-leisure"[\s\S]*?<\/section>/.exec(response.text)?.[0] ?? '';
    const studioRow = /<tr>(?:(?!<\/tr>)[\s\S])*סטודיו נועה[\s\S]*?<\/tr>/.exec(leisureGroup)?.[0] ?? '';
    expect(studioRow).not.toBe('');
    expect(studioRow).not.toContain('tag-review');
  });

  it('logs how many overrides it loaded, never which merchants', () => {
    const logs = logger.lines.join('\n');
    expect(logs).toContain('1 category overrides loaded');
    expect(logs).not.toContain('סטודיו נועה');
  });
});

describe('loadCategoryOverrides', () => {
  it('returns no overrides when no file is configured', () => {
    expect(loadCategoryOverrides(undefined).size).toBe(0);
  });

  it('fails fast when the configured file is missing', () => {
    expect(() => loadCategoryOverrides(join(tmpdir(), 'no-such-overrides-file.json'))).toThrow();
  });
});
