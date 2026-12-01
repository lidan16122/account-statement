import { defineConfig } from 'vitest/config';

/** Runs every workspace package's own Vitest config as one suite. */
export default defineConfig({
  test: {
    projects: ['packages/*', 'apps/*'],
  },
});
