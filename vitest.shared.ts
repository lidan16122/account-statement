import { defaultClientConditions, defaultServerConditions } from 'vite';

/** Package-export condition that points workspace packages at their TypeScript source. */
export const SOURCE_CONDITION = 'source';

/**
 * Resolve options every package's Vitest config spreads in, so tests import sibling
 * workspace packages from `src/` and never need a build first.
 */
export const sourceResolveConfig = {
  resolve: { conditions: [SOURCE_CONDITION, ...defaultClientConditions] },
  ssr: { resolve: { conditions: [SOURCE_CONDITION, ...defaultServerConditions] } },
};
