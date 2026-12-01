# account-statement

Turns one monthly Isracard credit-card export (`.xlsx`, as downloaded from Bank Leumi) into a
self-contained, category-grouped Hebrew HTML report. The user uploads the file on a one-page
web app, previews the report and downloads it. Nothing is stored: no database, no login, no
history, no files on disk.

## Requirements

- Node 26 LTS (`.nvmrc`)
- pnpm 12: `npm install --global pnpm`
- Docker, only to build the Cloud Run image

## Getting started

```
pnpm install
pnpm dev            # API on http://localhost:3000, web app on http://localhost:5173
```

Open http://localhost:5173 and drop an export onto the page. Vite proxies `/api` to the API.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Builds the packages, then runs package watchers, the API (port 3000) and Vite (port 5173) |
| `pnpm test` | Every Vitest project: core, report, api, web |
| `pnpm lint` | ESLint, strict type-aware rules |
| `pnpm typecheck` | `tsc` for every package and the scripts |
| `pnpm build` | Builds core, report, the API and the web app |
| `pnpm fixture:generate` | Rewrites the anonymized test fixtures in `packages/core/test/fixtures/` |
| `pnpm render:local <file.xlsx>` | Renders a real export into `samples/private/` (git-ignored) |

## Repository layout

```
packages/core      pure TypeScript: types, xlsx grid reader (SheetJS), Isracard parser,
                   categorizer and keyword rules, report model with the totals check
packages/report    React components rendered with renderToStaticMarkup into one HTML string
apps/api           NestJS: POST /api/reports, upload checks, rate limit, Dockerfile
apps/web           React + Vite + PrimeReact 10, Hebrew RTL upload page
scripts            fixture generator and local renderer
vendor             SheetJS tarball (see vendor/README.md)
.claude/skills/statement-report-design   the report's design contract
```

`packages/core` imports no framework, so a future scheduled scraper job or a MongoDB-backed
history can reuse the parser, the categorizer and the model as they are.

## How a report is made

1. `readSheetGrid` checks the zip signature and the declared uncompressed size (zip-bomb
   guard), then reads the first sheet with SheetJS into a grid of raw values.
2. `parseIsracardStatement` finds the header fields, the pending section and the charged
   section by their Hebrew text, and maps columns by header name, never by position.
3. `buildReportModel` checks that the charged rows add up to both the section's total row and
   the header total (otherwise `TOTALS_MISMATCH`), categorizes every row and precomputes
   totals, shares and counts.
4. `renderReportHtml` renders the model with the CSS and fonts inlined. No scripts, no
   external requests.

### Money

Every amount is an integer number of agorot (₪12.34 → `1234`) from the parser onward. Floats
are never summed. Amounts become display strings only in `packages/report/src/format`.

### Categories

Nine fixed categories (ids and colors in the design skill). Each merchant goes through:

1. **Overrides**: exact `merchantKey` → category (`CategoryOverrides`; v1 has none).
2. **Keyword rules**: `packages/core/src/categorize/rules.json`, matched against the normalized
   merchant name (lowercase, bidi marks stripped, whitespace collapsed, suffixes such as בע"מ
   removed). Keywords of three characters or fewer match whole words only. When several
   keywords match, the longest wins.
3. **Fallback**: `misc` with `categorySource: "fallback"`, shown with a "ללא סיווג" tag.

## API

`POST /api/reports`: multipart form, one file in the field `file`, at most 5 MB.

- **200**: `text/html; charset=utf-8`, `Content-Disposition: attachment; filename="statement-YYYY-MM.html"`, `Cache-Control: no-store`.
- **Errors**: JSON `{ "status": number, "code": string, "message": string }`.

| Code | Status | When |
|---|---|---|
| `FILE_TOO_LARGE` | 413 | Over 5 MB |
| `UNSUPPORTED_FILE` | 415 | Missing file, not `.xlsx`, not a zip, unreadable, or expands too far |
| `UNKNOWN_FORMAT` | 422 | Readable workbook, but not an Isracard export layout |
| `TOTALS_MISMATCH` | 422 | Charged rows do not add up to the file's totals |
| `RATE_LIMITED` | 429 | Too many uploads from one IP |
| `NOT_FOUND` | 404 | Unknown route |
| `INTERNAL_ERROR` | 500 | Anything unexpected |

Environment variables:

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` (`8080` in the image) | Listen port; Cloud Run sets it |
| `RATE_LIMIT_PER_WINDOW` | `10` | Uploads per IP per window |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Window length |
| `CORS_ORIGINS` | empty | Comma-separated allowed origins; empty means same-origin only |
| `TRUST_PROXY_HOPS` | `0` (`1` in the image) | Proxies in front of the app, so the rate limit sees the client IP |

The rate limit is kept in memory, per instance.

### Docker / Cloud Run

```
docker build -f apps/api/Dockerfile -t statement-api .
docker run --rm -p 8080:8080 statement-api
```

The image runs as the `node` user and holds only the API and its production dependencies.
`.dockerignore` keeps `samples/` out of the build context.

## Web app

One RTL page: drag and drop or choose a file, see the report in an `<iframe srcdoc>` with an
empty `sandbox` (no scripts, no access to the page), and download it. Each error code has a
Hebrew message in `apps/web/src/features/report-upload/i18n.he.ts`.

- `VITE_API_BASE_URL`: API origin for production builds; leave unset when the web app and
  API share an origin.
- If the static host sends a Content-Security-Policy, the preview iframe inherits it. Allow
  `style-src 'unsafe-inline'` and `font-src data:`, or the report renders unstyled.

## Privacy

- Real statements live only in `samples/private/`, which git ignores. Never copy their contents
  into code, tests, fixtures, logs or commits.
- Tests use the generated fixture: fake merchants and amounts, same layout.
- The API never logs file contents, merchant names, holder names or amounts; it logs request
  lines and error codes. A test checks this.

## Design

The report's markup, CSS, copy and formatting follow the project skill
`.claude/skills/statement-report-design/`. A test compares the rendered sample with
`reference.html`, and another fails if `packages/report/assets` drifts from the skill's CSS
and fonts.
