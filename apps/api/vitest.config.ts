import swc from 'unplugin-swc';
import { defineProject } from 'vitest/config';
import { sourceResolveConfig } from '../../vitest.shared.ts';

/** SWC compiles the Nest sources because Nest's DI needs decorator metadata, which Oxc does not emit. */
export default defineProject({
  ...sourceResolveConfig,
  oxc: false,
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    name: 'api',
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});
