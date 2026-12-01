# account-statement

Turns one monthly Isracard credit-card export (xlsx) into a self-contained, category-grouped
Hebrew RTL HTML report that the user previews in the browser and downloads. v1 is stateless:
no database, no login, no history, nothing written to disk.

## Stack
- pnpm monorepo, TypeScript strict everywhere, Node 26 LTS (`.nvmrc`).
- `packages/core`: pure TypeScript, no framework imports. Domain types, xlsx grid reader
  (SheetJS), Isracard parser, merchant normalization, categorizer, report model + totals check.
- `packages/report`: React components rendered with `renderToStaticMarkup` into one HTML string.
- `apps/api`: NestJS. `POST /api/reports` (multipart, field `file`) returns the HTML as an attachment.
- `apps/web`: React + Vite + PrimeReact/PrimeFlex, one Hebrew RTL page; dev proxy to the API.
- Tests: Vitest everywhere. SheetJS is vendored under `vendor/` as a `file:` dependency;
  never install `xlsx` from npm (0.18.5 has known high-severity CVEs).

## Layout
```
packages/core/     src/{money,parsing,categorize,report-model,errors}, rules.json, test fixtures
packages/report/   src/{components,format,copy}, assets/ (copy of the skill's CSS + fonts)
apps/api/          src/{api,bll,config}, Dockerfile (Cloud Run)
apps/web/          src/{features/report-upload,pages,services,config}
scripts/           generate-fixture.ts, render-local.ts
vendor/            sheetjs tarball
.claude/skills/statement-report-design/   the report design contract
```
Core must stay framework-free so the API, a future scheduled scraper job and future
MongoDB-backed history can all reuse it.

## Money rule
Every amount is an integer number of agorot (₪12.34 → 1234) from the parser onward.
Never sum or store floats. Convert to display strings only in `packages/report/src/format`.
Ratios (shares, bar widths) are the only non-integer numbers.

## Privacy rules
- Real statements live only in `samples/private/` (git-ignored). Never copy their contents
  into code, tests, fixtures, logs, commits or chat output.
- Tests use the generated, anonymized fixture (`pnpm fixture:generate`).
- The API processes uploads in memory and saves nothing. Never log file contents,
  merchant names, holder names or amounts; log error codes and request ids only.
- Rendered reports of real files stay in `samples/private/`.

## Design
The report's markup, CSS, copy and formatting are defined by the project skill
`.claude/skills/statement-report-design/` (SKILL.md, reference.html, report.css, fonts,
sample-report.json). Read SKILL.md before touching anything that ends up in the report.

## Commands
```
pnpm install
pnpm dev                 # api on :3000 and web on :5173 (proxy /api)
pnpm test                # vitest, all projects
pnpm lint                # eslint
pnpm typecheck           # tsc --noEmit across the workspace
pnpm build               # core → report → api, web
pnpm fixture:generate    # rewrite the anonymized test fixtures
pnpm render:local <file.xlsx>   # render a real export into samples/private/
```

## Working rules
Commits and pushes only after explicit approval. No pull requests from Claude.
