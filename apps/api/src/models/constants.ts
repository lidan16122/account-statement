/** Every route lives under /api, which the web app's dev proxy forwards. */
export const API_PREFIX = 'api';

/** Injection token for the categorizer the report service uses. */
export const CATEGORIZER = Symbol('CATEGORIZER');

/** Injection token for the categorizer's suggester: the LLM that decides every category. */
export const CATEGORY_SUGGESTER = Symbol('CATEGORY_SUGGESTER');

/** Injection token for the reader of uploaded PDFs' text. */
export const PDF_TEXT_READER = Symbol('PDF_TEXT_READER');

export const HTML_CONTENT_TYPE = 'text/html; charset=utf-8';

/**
 * Limits for the worker that reads one PDF. A three-page notice reads in well under a second
 * with tens of megabytes; a file that needs more is refused rather than allowed to stall the server.
 */
export const PDF_WORKER_TIMEOUT_MS = 10_000;
export const PDF_WORKER_MAX_OLD_GENERATION_MB = 256;
export const PDF_WORKER_MAX_YOUNG_GENERATION_MB = 32;
