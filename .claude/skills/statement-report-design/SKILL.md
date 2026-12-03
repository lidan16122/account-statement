---
name: statement-report-design
description: Design system and HTML markup contract for the monthly credit-card statement report — a single self-contained Hebrew RTL HTML file with a card hero, a category breakdown and colored category groups. Use this skill whenever you build, change, style, refactor, test or review the report renderer or anything that ends up in the generated HTML report, including templates, CSS, category names or colors, money/date formatting, row tags (installments, refunds, standing orders, discounts, foreign currency), pending transactions, dark mode, print, or snapshot tests of the output — even for a one-line tweak.
---

# Statement report design

The app turns one month of a credit-card export into one HTML file that the cardholder downloads and opens in a browser, often offline and months later. The report's job: show where the money went this month at a glance, then let the reader check every row against the card company's statement.

## Files in this skill

- `assets/reference.html` — the canonical output, rendered from `sample-report.json`. It links `report.css` and the fonts by relative path so it's readable; open it in a browser to see the target. When unsure how something should look or be marked up, match this file.
- `assets/report.css` — the complete stylesheet and design tokens. Use it as-is rather than rewriting it.
- `assets/sample-report.json` — the report model the renderer receives, with fake data that covers every edge case (installments, refund, discount, foreign currency, standing orders, uncategorized row, pending row, empty category). Use it as the main test fixture.
- `assets/fonts/` — IBM Plex Sans Hebrew 400/500/600, Hebrew and Latin subsets, SIL Open Font License (`OFL.txt` ships with them).

## Rules that keep the report correct

1. **One self-contained file.** Inline `report.css` into a `<style>` tag and replace every `url("fonts/…")` with `data:font/woff2;base64,…`. No `<link>`, no external scripts, images or fonts, no network calls. The file is opened offline, and an external request would also reveal that someone opened a financial report.
2. **No JavaScript.** Collapsing groups uses `<details open>`; anchors handle navigation. Don't add scripts for things the markup already does.
3. **Encode every string that comes from the statement** (merchant, holder, card name). It's untrusted input from an uploaded file. Rely on the template engine's default HTML encoding and never output data as raw HTML.
4. **The view displays; it doesn't calculate money.** Totals, category totals, shares and counts arrive precomputed in the report model, as integer agorot computed in the domain layer. The view may sort and format, and may derive display ratios (stripe and bar widths) from those totals.
5. **Never render when `totals.verified` is false.** The renderer should throw and the app should show an error. A wrong report is worse than none.
6. **RTL throughout.** `<html lang="he" dir="rtl">`. Use logical properties (`inline-start`/`inline-end`) for layout.
7. **Every number goes in `<bdi class="num">…</bdi>`** so bidi can't reorder it and digits are tabular.

## Design tokens

Base palette (light / dark), defined as CSS variables in `report.css`:

| Token | Light | Dark | Use |
|---|---|---|---|
| `--page` | #EDF0F4 | #10141C | page background |
| `--surface` | #FFFFFF | #181E29 | group panels |
| `--ink` | #172033 | #E7EAF1 | main text |
| `--muted` | #5E6779 | #A2AABA | secondary text, dates, tags |
| `--faint` | #8A92A3 | #737C8E | struck prices, review-tag outline |
| `--rule` | #DDE2E9 | #283041 | dividers, tag outlines |
| `--card` | #1A2234 | #222B3F | the card face |
| `--gold` | #D6B565 | #DDBF74 | card tier name, chip |
| `--save` | #2F8F4E | #5CC67E | refunds, discounts, verification check |

Categories, in the fixed order the user chose. The names are MAX's public category list (without MAX's own card products), so they match a scheme Israeli cardholders know; generated text writes מט״ח with gershayim. The `id` is the stable key used in CSS variables (`--cat-{id}`) and anchors (`#cat-{id}`):

| # | id | Name | Light | Dark |
|---|---|---|---|---|
| 1 | travel | טיסות ותיירות | #2E8FD6 | #4FA8EC |
| 2 | dining | מסעדות, קפה וברים | #EE7A2F | #F6934E |
| 3 | fashion | אופנה | #D9559B | #EA75B3 |
| 4 | beauty | קוסמטיקה וטיפוח | #B553C9 | #CC77DD |
| 5 | grocery | מזון וצריכה | #3CA65A | #56C075 |
| 6 | home | עיצוב הבית | #9A8A2E | #BCAB4C |
| 7 | electronics | חשמל ומחשבים | #7A5AD8 | #9A80EF |
| 8 | transport | תחבורה ורכבים | #5767DB | #7C89F2 |
| 9 | energy | דלק, חשמל וגז | #17A2C2 | #3DBEDC |
| 10 | leisure | פנאי, בידור וספורט | #D9A21A | #EDC044 |
| 11 | health | רפואה ובתי מרקחת | #DB4747 | #EE6767 |
| 12 | pets | חיות מחמד | #9A6236 | #C08658 |
| 13 | books | ספרים ודפוס | #1EA393 | #38BEAD |
| 14 | telecom | שירותי תקשורת | #57738F | #7E9AB6 |
| 15 | insurance | ביטוח | #2D4A8A | #4D6DB3 |
| 16 | government | עירייה וממשלה | #9E3550 | #C95F7A |
| 17 | transfers | העברת כספים | #79B12E | #94CC4A |
| 18 | cash | משיכת מזומן | #2B7A52 | #4FA677 |
| 19 | forex | מט״ח | #19707F | #3E9AAA |
| 20 | misc | שונות | #8B94A7 | #A3ABBB |

Category colors only ever identify a category: swatch, stripe segment, group edge, tinted group header, breakdown bar, pending dot. Text is never placed on a category color. Adding a category means adding its color to both the light and dark sets.

Type: one family, IBM Plex Sans Hebrew. Weight 400 for body, 500 for amounts and breakdown names, 600 for headings and totals. Sizes: 12 tags, 13 meta (dates, counts, percentages), 15 body, 17 group headings and sums, 30 page title (24 on mobile), 38 card total (32 on mobile).

Dark mode follows `prefers-color-scheme`; the dark tokens are already in `report.css`.

## Page structure

```
┌───────────────────────────────────────────────────────────┐
│                               פירוט עסקאות, נובמבר 2026  │ h1
│              22 עסקאות לחיוב ב-02.11.2026. החיוב עדיין…  │ lede
├──────────────────────────────┬────────────────────────────┤
│ breakdown, sorted by amount  │ ┌──── card ────────────┐   │
│ ■ name        ₪amount   %    │ │ tier           chip  │   │
│ ▬▬▬▬▬▬▬ bar                  │ │ לחיוב ב-…            │   │
│ …   (non-empty only)         │ │ ₪3,883.56            │   │
│                              │ │ holder     •••• 1234 │   │
│                              │ │▓▓▓▓▓ stripe ▓▓▓▓▓▓▓▓▓│   │
├──────────────────────────────┴────────────────────────────┤
│ ▌group: travel      (fixed order, non-empty only)         │
│ ▌group: dining …                                          │
│ ללא עסקאות החודש: …                                      │
│ ┆ pending (dashed border)                               ┆ │
│ footer: ✓ verification, credit limit, categorization    │
└───────────────────────────────────────────────────────────┘
```

In RTL the card sits on the start (right) side and the breakdown on the end (left). At ≤720px they stack, card first. Page max width 900px.

The card is the one bold element on the page. Everything else stays quiet: no emoji or icons per category, no gradients, no shadows on groups, no extra "stat" cards.

## Components

Copy markup from `reference.html`. The behavior that isn't obvious from the markup:

**Card stripe.** One `<span>` per category whose total is > 0, ordered by total descending, `width` = category total ÷ sum of positive category totals. A category whose refunds bring it to ≤ 0 is left out of the stripe.

**Breakdown.** One `<li>` for each category with transactions, sorted by total descending, as `<a class="bd-row" href="#cat-{id}">`. Empty categories are left out: with twenty categories they would bury the ones that matter, and the empty-note line after the groups already names them. Bar width is relative to the largest category total.

**Category group.** Rendered only for categories with at least one transaction, in the fixed category order (not by amount, so each category stays in the same place every month):

```html
<section class="group" id="cat-{id}" style="--c:var(--cat-{id})">
  <details open>
    <summary>{chevron svg}<h2>{name}</h2><span class="g-count">{count}</span><span class="g-pct">{share}</span><span class="g-sum">{total}</span></summary>
    <table><colgroup><col class="c-date"><col><col class="c-amt"></colgroup><tbody>
      {rows}
    </tbody></table>
  </details>
</section>
```

Rows are sorted by purchase date descending, then by transaction id descending. After the groups, if any categories are empty, add one line: `<p class="empty-note">ללא עסקאות החודש: {names, comma-separated, fixed order}.</p>`

**Transaction row.**

```html
<tr><td class="date"><bdi class="num">{dd.MM}</bdi></td>
<td class="merchant"><span class="name">{merchant}</span><span class="tags">{tags}</span></td>
<td class="amt">{amount}</td></tr>
```

Omit `<span class="tags">` when a row has no tags.

**Tags**, in this order:

| Condition | Markup |
|---|---|
| `isRefund` | `<span class="tag tag-save">זיכוי</span>` |
| `installment` | `<span class="tag">תשלום {number} מתוך {total}</span>` then `<span class="tag">סה״כ עסקה {originalAmount}</span>` |
| `originalCurrency` ≠ `chargeCurrency` | `<span class="tag">במקור {originalAmount in originalCurrency}</span>` |
| flag `foreignWebsite` | `<span class="tag">אתר חו״ל</span>` |
| flag `standingOrder` | `<span class="tag">הוראת קבע</span>` |
| flag `discount` | `<span class="tag tag-save">הנחה {discountAmount}</span>` |
| `categorySource` = `fallback` | `<span class="tag tag-review">ללא סיווג</span>` |

A foreign website is not the same as a foreign currency: Netflix or Shein can be a foreign website charged in ₪. Keep them as separate tags.

**Amount cell.**
- Default: `<td class="amt">{chargedAmount}</td>`.
- Discount flag: `<td class="amt"><s class="was">{originalAmount}</s>{chargedAmount}</td>`. Use the strikethrough only for the discount flag. Installments also have charged < original, and they must not get one.
- Refund: `<td class="amt refund">` with the negative amount.

**Pending section.** Rendered only when there are pending transactions. Dashed border, a dot in the row's category color before the merchant, amount = original amount in its currency. Pending amounts are never counted in totals, the stripe or the breakdown.

**Empty month.** With no charged transactions, keep the masthead and the card (total ₪0.00, stripe empty), drop the breakdown and groups, and show `<p class="empty-month">לא היו עסקאות לחיוב החודש.</p>` after the hero.

**Footer**, three lines:
1. `<span class="ok">✓</span>סכום {count} העסקאות ({total}) תואם את סה״כ החיוב בקובץ המקורי.`
2. `מסגרת האשראי {creditLimit}, נותרו לניצול {creditRemaining}. המסגרת משותפת ל{creditLimitScope}.` Omit the second sentence when `creditLimitScope` is missing.
3. `הקטגוריות נקבעו אוטומטית לפי שם בית העסק.`

## Formatting

- **Money:** amounts arrive as integer agorot (minor units: 123456 means ₪1,234.56). Split them with integer division by 100, never through a float. Display: symbol prefix, thousands separator, two decimals: `₪1,234.56`. Negative amounts use U+2212 before the symbol: `−₪129.90`. Symbols: ILS ₪, USD $, EUR €, GBP £; any other currency uses its ISO code and a space.
- **Dates:** rows `dd.MM`; lede and card `dd.MM.yyyy`.
- **Percentages:** share × 100, one decimal, rounded half up from the four-decimal share: `0.2569` → `25.7%`, `0.0225` → `2.3%`.
- **Counts:** 1 → `עסקה אחת`; otherwise `{n} עסקאות`.
- **Merchant names:** trimmed, internal whitespace collapsed, otherwise exactly as in the source. Don't translate or change letter case.
- **Hebrew abbreviations in generated text** use gershayim ״ (U+05F4): `חו״ל`, `סה״כ`. Source files use an ASCII `"`.

## Exact copy

| Where | Text |
|---|---|
| `<title>` and h1 | `פירוט עסקאות, {billingMonthLabel}` |
| Lede | `{count} לחיוב ב-{dd.MM.yyyy}.` plus ` החיוב עדיין אינו סופי.` when `isFinal` is false |
| Card due label | `לחיוב ב-{dd.MM.yyyy}` |
| Card aria-label | `סה״כ לחיוב {total}` |
| Hero aria-label | `סיכום החודש` |
| Breakdown aria-label | `סכום לפי קטגוריה` |
| Pending title | `עסקאות שטרם נקלטו` |
| Pending note | `לא נכללות בסכום החיוב, והסכום עוד עשוי להשתנות.` |

## Report model

`sample-report.json` is the contract between the domain layer and the renderer (`schemaVersion` 3):

- **Units:** every money field is an integer number of agorot (minor units of its currency; cents for a USD `originalAmount`): `statement.creditLimit`, `statement.creditRemaining`, `totals.charged`, `totals.sourceTotal`, `categories[].total`, each transaction's `originalAmount`, `chargedAmount` and `discountAmount`, `pending.total` and each pending `originalAmount`. `share` is the only fractional number: a ratio from 0 to 1 with four decimals. Version 1 used decimal shekels.
- `statement`: `issuer`, `cardName`, `last4`, `holder`, `billingMonth` (yyyy-MM), `billingMonthLabel`, `chargeDate` (ISO), `isFinal`, `creditLimit`, `creditRemaining`, `creditLimitScope`, `sourceFileName`.
- `totals`: `charged`, `transactionCount`, `sourceTotal` (the total row in the source file), `verified`.
- `categories`: all 20 in fixed order, empty ones included, each with `id`, `name`, `total`, `share` (0–1), `count`, `transactions`.
- Transaction: `id` (voucher number, string), `purchaseDate`, `merchant`, `originalAmount`, `originalCurrency`, `chargedAmount`, `chargeCurrency`, `flags` (`foreignWebsite`, `standingOrder`, `discount`), optional `installment` {`number`, `total`}, optional `discountAmount`, optional `isRefund`, `categoryId`, `categorySource` (`llm`: the LLM chose it; `issuer`: reserved for a category the card issuer states; `fallback`: the LLM could not place the merchant, so it sits in misc). Only `fallback` changes the markup (the review tag).
- `pending`: `total` and `transactions` (no charged amount).

## Motion, accessibility, print

- One animation: the card stripe sweeps in on load. The group chevron rotates when a group opens or closes. Nothing else animates. Both are disabled under `prefers-reduced-motion`.
- Keyboard focus is visible on group summaries and breakdown links (already in `report.css`).
- Print keeps category colors (`print-color-adjust: exact`) and avoids breaking a group across pages.

## Checking a change

1. Render `assets/sample-report.json` with the project's renderer.
2. Compare the output to `assets/reference.html` with a snapshot test. Every difference should be intentional.
3. Take screenshots at 1100px light, 1100px dark and 390px light, and compare them with `reference.html` at the same sizes.
4. Confirm the output has no external references: no `http` URLs and no `url(` that isn't a `data:` URI.
5. If you change the design on purpose, update `reference.html`, `report.css`, `sample-report.json` and this file together, so the reference stays canonical.
