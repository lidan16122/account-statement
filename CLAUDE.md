# account-statement

Turns one monthly Isracard credit-card export (xlsx) into a self-contained, category-grouped
Hebrew RTL HTML report that the user previews in the browser and downloads. v1 is stateless:
no database, no login, no history, nothing written to disk. README.md has the full details.

## Stack
- pnpm 12 monorepo, TypeScript 6 strict everywhere, Node 26 LTS (`.nvmrc`).
- `packages/core`: pure TypeScript, no framework imports. Domain types, xlsx grid reader
  (SheetJS), Isracard parser, merchant normalization, categorizer, report model + totals check.
- `packages/report`: React components rendered with `renderToStaticMarkup` into one HTML string.
- `apps/api`: NestJS 12. `POST /api/reports` (multipart, field `file`) returns the HTML as an attachment.
- `apps/web`: React + Vite + PrimeReact 10.9 (last MIT release) + PrimeFlex, one Hebrew RTL page.
- Tests: Vitest everywhere. SheetJS is vendored under `vendor/` as a `file:` dependency;
  never install `xlsx` from npm (0.18.5 has known high-severity CVEs). Don't upgrade to
  PrimeReact 11: it needs a commercial license key.

## Layout
```
packages/core/     src/{enums,errors,money,text,xlsx,parsing/isracard,categorize,report-model}
packages/report/   src/{components,format,layout,copy,styles}, assets/ (copy of the skill's CSS + fonts)
apps/api/          src/{api,bll,config,models}, Dockerfile (Cloud Run, build from repo root)
apps/web/          src/{features/report-upload,pages,services,config,components}
scripts/           generate-fixture.ts, render-local.ts
vendor/            sheetjs tarball
.claude/skills/statement-report-design/   the report design contract
```
Workspace packages export a `source` condition that points at `src/`; Vitest, Vite and the
`tsconfig.json` files use it, so tests need no build. `tsconfig.build.json` emits `dist/`.

## Money rule
Every amount is an integer number of agorot (₪12.34 → 1234) from the parser onward.
Never sum or store floats. Convert to display strings only in `packages/report/src/format`.
Ratios (shares, bar widths) are the only non-integer numbers.

## Privacy rules
- Real statements live only in `samples/private/` (git-ignored, docker-ignored). Never copy
  their contents into code, tests, fixtures, logs, commits or chat output.
- Tests use the generated, anonymized fixture (`pnpm fixture:generate`).
- The API processes uploads in memory and saves nothing. Never log file contents,
  merchant names, holder names or amounts; log error codes and request lines only.

## Categorization
Layers: private overrides → keyword rules (`packages/core/src/categorize/rules.json`) → misc
fallback. rules.json is a general dictionary of category words and well-known brands; never add
local businesses or people from a real statement to it (the repo is public). Those go in the
git-ignored `samples/private/category-overrides.json` (format: `samples/category-overrides.example.json`;
the API reads it from `CATEGORY_OVERRIDES_FILE`).

## Design
The report's markup, CSS, copy and formatting are defined by the project skill
`.claude/skills/statement-report-design/`. Read SKILL.md before touching anything that ends up
in the report; the parity test compares the rendered sample with reference.html.

## Commands
```
pnpm install                     # pnpm 12 runs build scripts only for allowBuilds in pnpm-workspace.yaml
pnpm dev                         # api :3000, web :5173 (proxy /api)
pnpm test | pnpm lint | pnpm typecheck | pnpm build
pnpm fixture:generate            # rewrite the anonymized test fixtures
pnpm render:local <file.xlsx>    # build packages, render a real export into samples/private/
```

## Working rules
Commits and pushes only after explicit approval. No pull requests from Claude.
