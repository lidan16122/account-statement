/** Every route lives under /api, which the web app's dev proxy forwards. */
export const API_PREFIX = 'api';

/** Injection token for the categorizer the report service uses. */
export const CATEGORIZER = Symbol('CATEGORIZER');

export const HTML_CONTENT_TYPE = 'text/html; charset=utf-8';
