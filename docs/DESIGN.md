# ZimplyTax DESIGN.md (agent brief, read before any design slice)

Written 2026-12-17 (slice DESIGN-BRIEF). Facts come from `site/css/tokens.css`, `site/css/app.css`, `CLAUDE.md` and `docs/DESIGN-AUDIT-2026-12-16.md` (measured). Line numbers are as of that date; re-grep before relying on one. Source for the method: `reports/ui-libraries-lessons-2026-12-17.md` in the workspace (one video, so ESTIMATED until two more sources agree).

## 1. Tokens (the only source of design values)

All values live in `site/css/tokens.css`. Never write a new hex colour, size or radius in `app.css`; add a token first.

| Role | Token and value (light) | Dark value | Line |
|---|---|---|---|
| Page background | `--bg` #FFF6E5 (cream) | #1B1638 | 5, 47 |
| Card and field surface | `--bg-2` #FFFFFF | #262050 | 6, 48 |
| Text, soft text | `--ink` #241E45, `--ink-soft` #57507A | #F4F1FF, #C3BCE8 | 7-8, 49-50 |
| Border | `--line` #EADFC8 | #3A3370 | 9, 51 |
| The one action colour | `--primary` #5B3CF0, `--primary-ink` #FFF, `--primary-press` #4729D6 | #A898FF, #160F3A, #C2B7FF | 10-12, 52-54 |
| Accents (decoration, progress, highlights) | `--sun` #FFC93C, `--mint` #2BBF8E, `--sky` #4CC9F0, `--coral` #FF7A59 | sun #FFD166 | 13-17, 55 |
| Focus ring | `--focus` #0A84FF | #8CC8FF | 18, 57 |
| Missing answer, result good, result owe | `--danger` #B3261E, `--good` #0B7A55, `--warn` #9A4A00 | #FFB4A9, #5FE0B0, #FFC27A | tokens.css |
| Text on a fill | `--on-mint` #241E45 (no use yet), `--on-sky` #0F2F45, `--on-sun` #241E45 | the same | tokens.css |
| Behind the W-2 photo cut-out | `--paper` #FFFFFF | the same | tokens.css |

- Type: one family, `--font` (ui-rounded, system stack, no web font), line 21. Scale `--fs-xs` 0.8125rem, `--fs-s` 0.9375rem, `--fs-m` 1.0625rem (body, 17 px), `--fs-l` 1.375rem, `--fs-xl` clamp(1.75rem, 6vw, 2.5rem), lines 22-26. Body line height 1.5 (`app.css:12`).
- Spacing: `--sp-1..7` = 4, 8, 12, 16, 24, 32, 48 px (lines 28-34). Column width `--max` 760 px (line 42).
- Radius: `--r-s` 10, `--r-m` 18, `--r-l` 28, `--r-pill` 999 (lines 36-39). Buttons are pills, fields and choices 18, speech bubbles 28.
- Touch: `--tap` 48 px (line 41); every target at least 44 px both ways (audit F1, F2 fixed).
- Motion: short and physical. Button press 0.08 s translate (`app.css:116-118`), guide `bob` 3.2 s (66-67), `pop` 0.6 s (187-188), no confetti (removed in ZT-D4), radio dot 0.1 s (243). Reduced motion kills all of it (`app.css:178-183, 218-223`). Any new motion needs the same reduced-motion rule.
- Modes: light first, dark under `prefers-color-scheme` on screen only (print is always light). Contrast 4.5:1 or better; measured lowest 4.98 light, 6.12 dark. `forced-colors` handled (`app.css:217`).
- Copy tone: simple enough for a 5-year-old, short sentences, one idea per screen, an "explain it to me" bubble on every question, errors name the problem and the way out in the guide's voice. Words live in `site/data/i18n/<lang>.json` (`js/lib/i18n.js`); a missing key shows the key. Never hard-code visible text in JS or HTML.
- Languages: owner target is English, Spanish, French, German, Russian, Chinese and Arabic (RTL), machine translation flagged. Today the code knows only `en` and `he` (`i18n.js:8-9`, Hebrew is a machine draft behind `?lang=he`, `docs/hebrew.md`). The other six are NOT built (unknown cost). Use logical properties (`inset-inline-start`, `padding-inline`, `text-align: start`) so RTL needs no rewrite; never size a box to English text length.

## 2. Brand non-negotiables (from CLAUDE.md)

- Register B (owner decision 2026-12-18): calm on money and tax screens (questions, review, result, forms, save): flat surfaces, one accent (primary), mint only for a good amount, tabular numerals, no confetti, the guide stands still. Playful only on the welcome and help screens (`.hero`): the guide bobs, the main button keeps its pressable edge. One guide character, light and dark both complete.
- Every screen shows "Practice version, not for filing yet" until G1 (legal) and G2 (tax professional) sign off (`.practice`, `app.css:24`).
- Privacy is the product: no outside host, no script, font or analytics from elsewhere, CSP `connect-src 'self'`, no inline scripts. Design may not add a request to another origin (`scripts/check.py` fails on it).
- Interview language readable by a 5-year-old; no jargon without the bubble.
- No em dashes anywhere. No real taxpayer data in any screenshot, fixture or test.
- Updates never lose typed input (no automatic reload while a field is dirty).
- Engine and forms are not design: never touch `js/tax/` or PDF maps in a design slice.

## 3. Parts the site already has (reuse, do not reinvent)

| Part | Where | Notes |
|---|---|---|
| Primary button `.btn` (pill, hard shadow), `.btn.ghost`, `.btn.warn`, `.btn.small`, `.btn.wide`, `.link` | `app.css:98-124` | One filled `.btn` per screen. `.warn` (error colour) only on a button that removes something: outlined to ask, filled to confirm |
| Practice banner, top bar, brand | `app.css:24, 33, 39` | Safe-area insets built in (215) |
| Footer with language link | `app.css:158-175` | Links 44 px wide |
| Update notice `.update` | `app.css:139-156`, `js/lib/update.js` | Never reloads over typed input |
| Cards `.cards`, `.card`, `.dot` | `app.css:69-96`, `js/screens/welcome.js` | Three-up from 600 px |
| Hero and guide (`.hero`, `.guide`, `.bob`, `.pop`) | `app.css:64-67, 186-188` | One guide, never a second mascot |
| Speech bubble and "explain" bubble | `app.css:126-135, 236-237` | |
| Question screen: progress row, choices (radio cards), fields `.field`, `.text-in`, `.field-error` | `app.css:225-257`, `js/screens/interview.js`, `js/lib/interview.js` | Native inputs, restyled |
| Trail `.trail`, `.walker`, `.says` | `app.css` "Trail", `js/lib/trail.js` | The guide walks on the progress bar past five named stops (transform only, 0.5 s). `.says` is its one line: praise for a finished part, help on a page marked `hard` in `interview.json`. Still under reduced motion |
| Day calendar `.cal-*` | `app.css` "Calendar", `js/lib/calendar.js` | 44 px days, native buttons. Week starts on Sunday. The month is above its two buttons, in one row only from 27 rem, so 200% text fits at 375 px |
| Frames `.alert-box` (coral) and `.note-box` (sky) | `app.css`, below the result rules | Coral only for what the person must do or check (FBAR, "Please look at these"). Everything else that needs a frame is `.note-box` |
| Ways `.opt`, `.opt.best`, `.opt.off` | `app.css`, `js/screens/result.js` | Ways that cannot be used share one dashed card per reason, with full-strength text (no opacity) |
| Result headline `.big.good/.owe`, `.best-way`, guide band `.stage`, `.cheer-note` | `app.css:189-210, 286-292`, `js/screens/result.js` | No confetti; the guide stands still on money screens |
| Review, forms, save, W-2, privacy, disclaimer, failed | `js/screens/*.js` | One module per screen |
| Empty state ("no answers yet": title, lead, one `.btn`) | `js/screens/review.js:26-28` (same pattern on result and forms) | Honest, one action |
| Error and focus patterns | `.text-in[aria-invalid]` (214), `.choice:has(input:focus-visible)` (211) | Focus ring on every Tab stop, measured 14 of 14 |

## 4. Do and do not (agents)

Do:
- Name the part you reuse (section 3) and the leader you model (section 5) in the PR text.
- Native HTML first: `<dialog>`, `<details>`, `<progress>`, real `<button>` and `<label>`; style with tokens.
- One filled action per screen; secondary actions are `.ghost` or `.link`.
- Check the screen at 375 and 1440 px, light and dark, with the shell proofs (`scripts/verify_shell.py`) and the safe-area insets.
- Keep the speed budget: a page must stay one host, no layout shift. Audit baseline: median cold load 516 ms, first paint 328 ms, 25 requests, shift 0.0002 (single machine, noisy; measure 4+ runs before quoting a delta).
- Flair only when it keeps that budget and respects reduced motion; at most one quiet touch per screen.
- Rebuild `python3 scripts/build-manifest.py` for every shipped file change; run `python3 scripts/check.py` before the PR.

Do not:
- Add any dependency, UI library, icon font or web font. A proposal needs a written check of last release date, licence and weight, and a native alternative considered first (`docs/dependencies.md` is the model). Agent suggestions are not evidence.
- Use an outside component gallery or an MCP connector for design without the owner's decision; paste no part without a licence check.
- Write tax, legal, disclaimer, liability or refund wording. It goes to Omer Hanegbi or Omri Siri; the practice banner stays.
- Hard-code colours, pixel sizes or visible strings; add a second action colour, a second guide or gradients and glassy cards (the generic "vibe-coded" look).
- Promise a refund amount before the numbers are in.

## 5. The leader this site models

Leader: TurboTax, the interview-style filer (one question per screen, one strong main button, friendly tone). Checked against the free alternatives Cash App Taxes and the IRS Free File page.

Sources (all in this repo, each a measured read of a public page, 2026-12-14 and 2026-12-16):
1. `docs/DESIGN-AUDIT-2026-12-16.md` section 6: first-screen table, TurboTax, Cash App Taxes, IRS Free File, same Chrome at 375 px.
2. `docs/proof-m4.md`: ZT-M4 comparison, 9 of 10 against TurboTax (FreeTaxUSA blocked by a bot check, not bypassed).
3. Public pages of the three leaders, as read in those two files (TurboTax 43 words and one main button above the fold, Cash App Taxes 54 words and one pill button, IRS 100 words).

Taken: a single main button above the fold (ours ends at 550 px), a short claim as the headline, one question per screen with visible progress, an honest status line at the top (IRS "closed until January 2027" became our practice banner). Not taken: marketing density, third-party hosts (TurboTax contacted 64 other hosts, ZimplyTax 0).

Label: ESTIMATED for the form flow. The leaders' interview and form screens need an account, so only the start page was compared; this is below the three-source bar for interview behaviour. The "interview" claim rests on the leaders' public descriptions, not on screens we saw.

## 6. Biggest visible design gaps (ranked, with the measured value)

1. Save screen is too long and repeats itself: 2,930 px, five cards, 17 targets, 206 words, two near-identical backup cards (audit F5). Needs the owner's view before a change.
2. FIXED 2026-12-17 (ZT-HONEST): the result headline is balanced at 375 px and the confetti stays in the guide band, above the text (F4).
3. First screen too wordy: 74 words (80 whole view) against Cash App Taxes 54 and TurboTax 43; target about 50 (backlog ZT-M10, needs shorter text in every language).
4. Wide screens waste space and lines run long: 86 characters per line at 1440 px in a 728 px column (F8); target 65 or fewer.
5. Colours outside the tokens: 13 hex values in `app.css` (errors, result numbers, on-colour inks), so dark mode relies on luck (F7). Also the browser-default file picker on the save screen is unthemed (F11, size unknown).

Not ranked, unknown: Hebrew and RTL appearance (not audited), and every language beyond `en` and `he` (not built).
