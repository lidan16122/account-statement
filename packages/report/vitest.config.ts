import { defineProject } from 'vitest/config';
import { sourceResolveConfig } from '../../vitest.shared.ts';

export default defineProject({
  ...sourceResolveConfig,
  test: {
    name: 'report',
    environment: 'node',
    include: ['test/**/*.test.ts', 'test/**/*.test.tsx'],
  },
});
