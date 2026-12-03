/** The process environment as the config loaders read it. */
export type Environment = Readonly<Record<string, string | undefined>>;

const LIST_SEPARATOR = ',';

/** The variable's trimmed value, or undefined when it is unset or blank. */
export function readText(env: Environment, name: string): string | undefined {
  const value = env[name]?.trim();
  return value === undefined || value === '' ? undefined : value;
}

/** An integer of at least zero, or the fallback when unset; anything else is a configuration error. */
export function readNonNegativeInteger(env: Environment, name: string, fallback: number): number {
  return readIntegerAtLeast(env, name, fallback, 0, 'a non-negative integer');
}

/** An integer of at least one, or the fallback when unset; anything else is a configuration error. */
export function readPositiveInteger(env: Environment, name: string, fallback: number): number {
  return readIntegerAtLeast(env, name, fallback, 1, 'a positive integer');
}

/** A comma-separated list with blanks dropped; empty when unset. */
export function readList(env: Environment, name: string): string[] {
  return (env[name] ?? '')
    .split(LIST_SEPARATOR)
    .map((item) => item.trim())
    .filter((item) => item !== '');
}

function readIntegerAtLeast(env: Environment, name: string, fallback: number, minimum: number, expected: string): number {
  const raw = readText(env, name);
  if (raw === undefined) {
    return fallback;
  }
  const value = Number(raw);
  if (!Number.isInteger(value) || value < minimum) {
    throw new Error(`${name} must be ${expected}`);
  }
  return value;
}
