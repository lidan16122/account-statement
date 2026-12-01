# Vendored dependencies

## SheetJS Community Edition 0.20.3

- File: `xlsx-0.20.3.tgz`
- Source: https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz (same bytes as `xlsx-latest` on 2026-12-01)
- SHA-256: `8dc73fc3b00203e72d176e85b50938627c7b086e607c682e8d3c22c02bb99fe8`
- License: Apache-2.0

Why vendored: the `xlsx` package on the npm registry stopped at 0.18.5, which has known
high-severity CVEs (prototype pollution, ReDoS). SheetJS now publishes only on its own CDN.
`packages/core` installs this file as `"xlsx": "file:../../vendor/xlsx-0.20.3.tgz"`.

To upgrade: download the new tarball from https://cdn.sheetjs.com/, record its SHA-256 here,
update the `file:` path in `packages/core/package.json` and in `scripts/` users, run `pnpm install`.
