import 'reflect-metadata';
import type { LoggerService } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { MAX_UPLOAD_BYTES, type CategorySuggester } from '@statement/core';
import { readFileSync } from 'node:fs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { utils, write } from 'xlsx';
import { FIXTURE_CHARGED_ROWS, FIXTURE_PENDING_ROW } from '../../../packages/core/test/fixtures/isracard-fixture-rows.js';
import {
  PDF_FIXTURE_ABROAD_ROWS,
  PDF_FIXTURE_DOMESTIC_ROWS,
  PDF_FIXTURE_HOLDER,
} from '../../../packages/core/test/fixtures/isracard-pdf-fixture.js';
import { buildBlankPdf } from '../../../packages/core/test/helpers/blank-pdf.js';
import { FailingSuggester, FIXTURE_CATEGORY_ANSWERS, RecordingSuggester } from '../../../packages/core/test/helpers/fake-suggester.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { IsolatedPdfTextReader } from '../src/bll/external/isolated-pdf-text-reader.js';
import { LlmCategorySuggester } from '../src/bll/services/llm-category-suggester.service.js';
import { LlmFailureReason, LlmRequestError } from '../src/bll/external/llm-request.error.js';
import { loadAppConfig, type AppConfig } from '../src/config/app.config.js';
import {
  CATEGORY_SUGGESTER,
  PDF_TEXT_READER,
  PDF_WORKER_MAX_OLD_GENERATION_MB,
  PDF_WORKER_MAX_YOUNG_GENERATION_MB,
} from '../src/models/constants.js';
import { FakeLlmClient, readSentMerchants } from './llm/fake-llm-client.js';

const FIXTURES_DIR = new URL('../../../packages/core/test/fixtures/', import.meta.url);
const ENDPOINT = '/api/reports';
/** A placeholder key: every test either replaces the suggester or never uploads, so nothing reaches Gemini. */
const TEST_ENV = { LLM_API_KEY: 'test-only-key' };
/** PDF uploads start a worker that loads core from TypeScript source, which takes a second or two. */
const PDF_TEST_TIMEOUT_MS = 60_000;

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

/**
 * The app with a fake suggester in place of Gemini (the fixture's answers by default). Pass null
 * to keep the real one, for tests that check the wiring without uploading.
 */
async function createApp(
  logger: LoggerService,
  overrides: Partial<AppConfig> = {},
  suggester: CategorySuggester | null = new RecordingSuggester(),
): Promise<NestExpressApplication> {
  const config = { ...loadAppConfig(TEST_ENV), ...overrides };
  const builder = Test.createTestingModule({ imports: [AppModule.register(config)] });
  const withSuggester = suggester ? builder.overrideProvider(CATEGORY_SUGGESTER).useValue(suggester) : builder;
  const moduleRef = await withSuggester.setLogger(logger).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ logger });
  configureApp(app, config);
  await app.init();
  return app;
}

/** The table row of a merchant inside one category group of the rendered report, or '' when it is not there. */
function findRowInGroup(html: string, categoryId: string, merchant: string): string {
  const group = new RegExp(`<section class="group" id="cat-${categoryId}"[\\s\\S]*?</section>`).exec(html)?.[0] ?? '';
  return new RegExp(`<tr>(?:(?!</tr>)[\\s\\S])*${merchant}[\\s\\S]*?</tr>`).exec(group)?.[0] ?? '';
}

/** Statement values that must never reach the logs or the LLM. */
const HOLDER_CARD_AND_AMOUNTS = ['ישראלה ישראלי', 'טיטניום', '9876', '1,706.30', '170630', '1706.3', '18000', '180.00'];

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

  it(
    'turns the fixture PDF charge notice into the same kind of report',
    async () => {
      const response = await request(app.getHttpServer()).post(ENDPOINT).attach('file', readFixture('isracard-sample.pdf'), 'charges.pdf');

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toBe('text/html; charset=utf-8');
      expect(response.headers['content-disposition']).toBe('attachment; filename="statement-2026-11.html"');
      expect(response.text.startsWith('<!doctype html><html lang="he" dir="rtl">')).toBe(true);
      expect(response.text).toContain('<span class="name">BOOKING.COM HOTEL</span>');
      expect(response.text).toContain('<span class="total"><bdi class="num">₪1,543.66</bdi></span>');
      expect(response.text).not.toMatch(/https?:\/\//);
    },
    PDF_TEST_TIMEOUT_MS,
  );

  it.each([
    ['a PDF notice whose sections do not add up', readFixture('isracard-totals-mismatch.pdf'), 'm.pdf', 422, 'TOTALS_MISMATCH'],
    ['a PDF without a text layer', Buffer.from(buildBlankPdf(1)), 'scan.pdf', 422, 'UNKNOWN_FORMAT'],
    ['a password-protected PDF', readFixture('password-protected.pdf'), 'locked.pdf', 415, 'UNSUPPORTED_FILE'],
    ['a PDF renamed to .xlsx', readFixture('isracard-sample.pdf'), 'charges.xlsx', 415, 'UNSUPPORTED_FILE'],
    ['an xlsx renamed to .pdf', readFixture('isracard-sample.xlsx'), 'export.pdf', 415, 'UNSUPPORTED_FILE'],
  ])(
    'rejects %s',
    async (_case, bytes, fileName, status, code) => {
      const response = await request(app.getHttpServer()).post(ENDPOINT).attach('file', bytes, fileName);
      expect(response.status).toBe(status);
      expect(response.body).toEqual({ status, code, message: expect.any(String) });
    },
    PDF_TEST_TIMEOUT_MS,
  );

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

  it('never logs merchant names, the holder or amounts, from an xlsx or a PDF', () => {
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
      ...PDF_FIXTURE_ABROAD_ROWS.map((row) => row.merchant),
      ...PDF_FIXTURE_DOMESTIC_ROWS.map((row) => row.merchant),
      PDF_FIXTURE_HOLDER,
      'דנה לוי',
      '1,543.66',
      '154366',
    ];
    for (const secret of secrets) {
      expect(logs, secret).not.toContain(secret);
    }
  });
});

describe('PDF reading limits', () => {
  it('refuses a PDF whose worker runs past its deadline, through the whole app', async () => {
    const config = loadAppConfig(TEST_ENV);
    const hurriedReader = new IsolatedPdfTextReader({
      timeoutMs: 1,
      maxOldGenerationSizeMb: PDF_WORKER_MAX_OLD_GENERATION_MB,
      maxYoungGenerationSizeMb: PDF_WORKER_MAX_YOUNG_GENERATION_MB,
    });
    const moduleRef = await Test.createTestingModule({ imports: [AppModule.register(config)] })
      .overrideProvider(CATEGORY_SUGGESTER)
      .useValue(new RecordingSuggester())
      .overrideProvider(PDF_TEXT_READER)
      .useValue(hurriedReader)
      .setLogger(new RecordingLogger())
      .compile();
    const app = moduleRef.createNestApplication<NestExpressApplication>({ logger: new RecordingLogger() });
    configureApp(app, config);
    await app.init();
    try {
      const response = await request(app.getHttpServer()).post(ENDPOINT).attach('file', readFixture('isracard-sample.pdf'), 'charges.pdf');
      expect(response.body).toMatchObject({ status: 415, code: 'UNSUPPORTED_FILE' });
    } finally {
      await app.close();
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

describe('the configured LLM', () => {
  it('is the suggester the app uses, and the startup log names provider and model, never the key', async () => {
    const logger = new RecordingLogger();
    const app = await createApp(logger, {}, null);
    try {
      expect(app.get(CATEGORY_SUGGESTER)).toBeInstanceOf(LlmCategorySuggester);
      const logs = logger.lines.join('\n');
      expect(logs).toContain('LLM categorization: gemini, gemini-3.5-flash-lite');
      expect(logs).not.toContain(TEST_ENV.LLM_API_KEY);
    } finally {
      await app.close();
    }
  });
});

describe('LLM categorization', () => {
  const sample = () => readFixture('isracard-sample.xlsx');
  const fixtureMerchantKeys = Object.keys(FIXTURE_CATEGORY_ANSWERS);

  describe('with a suggester that answers', () => {
    const suggester = new RecordingSuggester();
    let response: request.Response;

    beforeAll(async () => {
      const app = await createApp(new RecordingLogger(), {}, suggester);
      response = await request(app.getHttpServer()).post(ENDPOINT).attach('file', sample(), 'a.xlsx');
      await app.close();
    });

    it('asks about every distinct merchant once per upload', () => {
      expect(suggester.batches).toEqual([fixtureMerchantKeys]);
    });

    it('puts each merchant in the category it got, and an "unknown" one in misc with the review tag', () => {
      expect(response.status).toBe(200);
      expect(findRowInGroup(response.text, 'energy', 'פזגז שירותים')).not.toBe('');
      const partnerRow = findRowInGroup(response.text, 'telecom', 'פרטנר תקשורת');
      expect(partnerRow).not.toBe('');
      expect(partnerRow).not.toContain('tag-review');
      expect(findRowInGroup(response.text, 'misc', 'סטודיו נועה')).toContain('tag-review');
    });
  });

  it('answers 503 CATEGORIZATION_UNAVAILABLE and no report when the suggester fails', async () => {
    const logger = new RecordingLogger();
    const app = await createApp(logger, {}, new FailingSuggester());
    try {
      const response = await request(app.getHttpServer()).post(ENDPOINT).attach('file', sample(), 'a.xlsx');
      expect(response.status).toBe(503);
      expect(response.headers['content-type']).toContain('application/json');
      expect(response.body).toEqual({ status: 503, code: 'CATEGORIZATION_UNAVAILABLE', message: expect.any(String) });
      expect(logger.lines.join('\n')).toContain('CATEGORIZATION_UNAVAILABLE: the category suggester could not answer');
    } finally {
      await app.close();
    }
  });

  describe('through the LLM suggester and a fake LLM client', () => {
    const logger = new RecordingLogger();
    const client = new FakeLlmClient((sent) => ({
      categories: readSentMerchants(sent).map(({ id, name }) => ({ id, category: FIXTURE_CATEGORY_ANSWERS[name] ?? 'unknown' })),
    }));
    let response: request.Response;

    beforeAll(async () => {
      const app = await createApp(logger, {}, new LlmCategorySuggester(client, 1_000));
      response = await request(app.getHttpServer()).post(ENDPOINT).attach('file', sample(), 'a.xlsx');
      await app.close();
    });

    it('sends the LLM the merchant names only, never the holder, the card or amounts', () => {
      expect(response.status).toBe(200);
      expect(client.requests).toHaveLength(1);
      const sentRequest = client.requests[0]!;
      expect(readSentMerchants(sentRequest).map((merchant) => merchant.name)).toEqual(fixtureMerchantKeys);
      const sent = JSON.stringify(sentRequest);
      for (const value of HOLDER_CARD_AND_AMOUNTS) {
        expect(sent, value).not.toContain(value);
      }
    });

    it('logs how many merchants it sent and categorized, never which', () => {
      const logs = logger.lines.join('\n');
      expect(logs).toContain('LLM categorization: 15 merchants sent in 1 request, 14 categorized, 1 unknown');
      for (const value of ['סטודיו נועה', 'פזגז', ...HOLDER_CARD_AND_AMOUNTS]) {
        expect(logs, value).not.toContain(value);
      }
    });
  });

  it('tries the LLM twice after a server error, then answers 503', async () => {
    const client = new FakeLlmClient(() => {
      throw new LlmRequestError(LlmFailureReason.HttpError, 500);
    });
    const logger = new RecordingLogger();
    const app = await createApp(logger, {}, new LlmCategorySuggester(client, 1_000));
    try {
      const response = await request(app.getHttpServer()).post(ENDPOINT).attach('file', sample(), 'a.xlsx');
      expect(response.status).toBe(503);
      expect(client.requests).toHaveLength(2);
      const logs = logger.lines.join('\n');
      expect(logs).toContain('LLM categorization retrying: http_error (HTTP 500)');
      expect(logs).toContain('LLM categorization failed: http_error (HTTP 500)');
    } finally {
      await app.close();
    }
  });
});
