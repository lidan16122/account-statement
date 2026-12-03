/** Every route lives under /api, which the web app's dev proxy forwards. */
export const API_PREFIX = 'api';

/** Injection token for the categorizer the report service uses. */
export const CATEGORIZER = Symbol('CATEGORIZER');

/** Injection token for the categorizer's suggester: the LLM that decides every category. */
export const CATEGORY_SUGGESTER = Symbol('CATEGORY_SUGGESTER');

export const HTML_CONTENT_TYPE = 'text/html; charset=utf-8';
