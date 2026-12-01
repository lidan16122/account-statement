/** Settings that differ per environment, read once from process.env at startup. */
export interface AppConfig {
  readonly port: number;
  /** Uploads one client IP may make per rate-limit window. */
  readonly rateLimitPerWindow: number;
  readonly rateLimitWindowMs: number;
  /** Browser origins allowed to call the API; empty means same-origin only. */
  readonly corsOrigins: readonly string[];
  /** Proxy hops in front of the app (1 on Cloud Run), so the rate limit sees the client's IP. */
  readonly trustProxyHops: number;
  /** Path of a private merchant → category overrides file; unset means no overrides. */
  readonly categoryOverridesFile?: string;
}

/** Injection token for AppConfig. */
export const APP_CONFIG = Symbol('APP_CONFIG');

const DEFAULT_PORT = 3000;
const DEFAULT_RATE_LIMIT_PER_WINDOW = 10;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;
const DEFAULT_TRUST_PROXY_HOPS = 0;
const LIST_SEPARATOR = ',';

type Environment = Readonly<Record<string, string | undefined>>;

/** Build the config from environment variables, falling back to local-development defaults. */
export function loadAppConfig(env: Environment): AppConfig {
  const categoryOverridesFile = env['CATEGORY_OVERRIDES_FILE']?.trim();
  return {
    port: readNonNegativeInteger(env, 'PORT', DEFAULT_PORT),
    rateLimitPerWindow: readNonNegativeInteger(env, 'RATE_LIMIT_PER_WINDOW', DEFAULT_RATE_LIMIT_PER_WINDOW),
    rateLimitWindowMs: readNonNegativeInteger(env, 'RATE_LIMIT_WINDOW_MS', DEFAULT_RATE_LIMIT_WINDOW_MS),
    corsOrigins: readList(env, 'CORS_ORIGINS'),
    trustProxyHops: readNonNegativeInteger(env, 'TRUST_PROXY_HOPS', DEFAULT_TRUST_PROXY_HOPS),
    ...(categoryOverridesFile ? { categoryOverridesFile } : {}),
  };
}

function readNonNegativeInteger(env: Environment, name: string, fallback: number): number {
  const raw = env[name];
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${name} must be a non-negative integer`);
  }
  return value;
}

function readList(env: Environment, name: string): string[] {
  return (env[name] ?? '')
    .split(LIST_SEPARATOR)
    .map((item) => item.trim())
    .filter((item) => item !== '');
}
