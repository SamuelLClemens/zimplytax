# ZimplyTax full audit, 2026-12-04 (delta on the T12 audit)

Scope: what the T12 audit (`docs/audit-v1.md`) did not measure. T12 covered the form field maps,
52 figures, 30 questions, 406 screen checks, privacy logs, and the offline and update flows on a
local copy. Those measurements are not repeated here. This audit adds: a code review of `site/js/`
(vendor excluded), security, design on rendered screens and rendered PDF pages, function on the
live site, and engineering health. Every finding carries a measured value or the word "unknown".

**The scores below are not a statement that the app is fit for filing.** Gates G1 (legal) and G2
(a tax professional) are open. The practice banner stays, and every PDF page carries the practice
stamp. Nothing in this report is legal or tax advice.

Measured on: `main` at `880156c`, live manifest `e740e151e5` (equal to `main`), 2026-12-04.

## 1. Scores (out of 10)

"Before" is `main` when this audit started (`05a3d1f`). "After" is `main` at `880156c`.

| Area | Before | After | Evidence |
|---|---|---|---|
| Code | 7.5 | 8.0 | 33 modules, 2,798 lines, largest file 437 lines, `app.js` 91 lines (limit 300). Engine is pure (no DOM, storage or network). Open: findings F, G. |
| Security | 7.5 | 8.5 | PBKDF2-HMAC-SHA256 at 600,000 rounds (equal to the OWASP figure), AES-GCM 256, key not extractable. CSP has `connect-src 'self'` and no inline scripts. Framing was allowed before, is refused now (finding E). Open: the rest of E. |
| Design | 7.5 | 7.5 | 56 screenshots (14 screens, 375 and 1440 px, light and dark): 0 with sideways scroll, banner on 56 of 56. Phone 8, desktop 6, dark mode 8, filled PDF 9. Nothing in design was changed. Open: findings I to N. |
| Functionality | 6.5 | 8.5 | Before: an update could erase the answers (finding C). After: full fictional interview on the live site with every other host blocked, 66 of 66 checks at both widths, 52 requests, all same-origin. |
| Tax accuracy | 6.0 | 7.5 | Two engine errors found and fixed with golden returns (findings A and B). Open: F2, F3, the rest of F4, F5, F7, F8, H and the UNVERIFIED list U1 to U9. |
| Overall | 7.0 | 8.0 | Mean of the five areas, rounded to the half point. |

How the numbers were set: each score is a judgment against the evidence in sections 3 and 4, not
a formula. The tax accuracy score is held under 8 while G2 is open, whatever the tests say.

## 2. The T12 findings, status today

| # | Finding (short) | Status on 2026-12-04 |
|---|---|---|
| F1 | Bona fide residence test offered to every green card holder | Fixed (PR 27) |
| F2 | Form 2555 Parts I to V left blank | Open, owned by the master session's form-map slice |
| F3 | Form 1116 columns and Part II details left blank | Open, waits for the 2026 Form 1116 (G3) |
| F4 | Amounts flagged "not computed" | Partly fixed (PR 30: senior deduction and Additional Medicare Tax). Open: tips, overtime, car loan interest (Schedule 1-A Parts II to IV) and the earned income credit |
| F5 | Figures under three sources | Open, flagged for G2 |
| F6 | Travel days counted as full days abroad | Fixed (PR 32, another session) |
| F7 | The 12-month period is always the calendar year | Open |
| F8 | Joint return: one test for both spouses | Warning shipped (PR 29). Per-spouse questions open |
| F9 | 15 advisory lines in `check_form_maps.py` | Open until the 2026 Form 1116 posts |
| F10 | `verify_polish.py` seed was stale | Fixed (PR 28) |
| F11 | Mailing addresses are the 2025 list | Open until January 2027 |
| F12 | Plan listed Schedule 2 | Settled (PR 30 produces Schedule 2) |
| F13 | W-2 boxes not asked | Box 5 asked (PR 27) and read by the W-2 reader (PR 35). Open: box 12, boxes 3 and 7 |
| F14 | Unvalidated relations between answers | Fixed: workdays (PR 28); the employer housing question was removed (PR 37) |
| F15 | Shekel amounts typed in dollars with no help | Open |
| F16 | Forms could not be made offline on first use | Fixed (PR 28) |

## 3. New findings

Severity: H = can make a printed return wrong or lose the person's work; M = misleads, or a guard
that does not run; L = hygiene.

| # | Sev | Finding | Measured value | Status |
|---|---|---|---|---|
| A | H | Form 8959 was produced when it is not required | 101 of 20,000 simulated W-2s under 200,000 (0.51%) got a 1 dollar payment on line 25c; box 5 typed as 0 turned all of box 6 into a payment (1,233 on line 25c, a 357 refund where 876 is owed) | Fixed, PR 33 |
| B | H | Form 2555 line 34 held only a housing extra, so the housing exclusion was 0 for a salaried person | Wages 180,000, Tel Aviv housing 45,000: line 36 was 0 and line 43 was 132,900; correct values are 23,736 and 156,636 | Fixed, PR 37 |
| C | H | An update reloaded the page in the middle of the interview | 4 answers before the update, 0 after, no update bar shown | Fixed, PR 34 |
| D | M | CI ran 6 of 8 test files; no browser check runs in CI | `test_interview.js` and `test_w2.js` were not in `guards.yml`. `check_form_maps.py` and 6 `verify_*.py` scripts still run only by hand | Partly fixed, PR 38 |
| E | M | No frame protection, and the referrer header did not match the page | Before: no `X-Frame-Options`, `Referrer-Policy: strict-origin-when-cross-origin`. After: `DENY` and `no-referrer` on `/` and `/js/app.js`; Chrome refuses a frame with `net::ERR_BLOCKED_BY_RESPONSE` | Fixed, PR 38. Rest of E below |
| E2 | L | Cloudflare Pages sends `access-control-allow-origin: *` | Present on every response. The files are public, so the exposure is the code, not user data | Open, owner decision |
| E3 | L | Unknown paths answer 200 with the app page | `/_headers` and any made-up path: HTTP 200, `text/html` | Open |
| E4 | M | The passcode rule accepts eight digits | `MIN_PASSCODE = 8`, no other rule. Eight digits are 10^8 guesses, 600,000 rounds each | Open, owner decision |
| E5 | L | The service worker does not check file hashes on install | The manifest holds a hash per file; `sw.js` uses only the version | Open |
| F | M | Any error inside a screen shows "not found" | `app.js` lines 48 to 52 catch every exception and show the not-found screen; `result.js` shows the engine's raw error text | Open |
| G | L | Constants outside `tax-2026.json` | 365 and 366 in `feie.js` and `lib/interview.js`, `THOUSANDTHS` in `feie.js`, further literals in `result.js`, `forms.js`, `screens/interview.js`. None is a tax amount; the day counts are calendar facts | Open |
| H | M | Schedule 8812 line 21 ignores the Additional Medicare Tax worksheet | `federal.js` line 221 adds boxes 4 and 6 only. Population: three or more children, the foreign tax credit path, Medicare wages over 200,000. Effect on a return: unknown (no golden case yet). UNVERIFIED until the worksheet is read from the 2026 instructions | Open |
| I | M | The forms screen tells the person to fill in forms that are not in the file | The file held Form 1040, Schedule 1, Schedule B and Form 2555; the "left blank" list still named Form 1116. The list was fixed text | Fixed, PR 41 |
| J | M | Money fields show bare digits | The field shows 120000; the review screen shows $120,000 | Open |
| K | M | Two phone screens are very long | At 375 px: calendar 4,711 px, review 4,141 px (28 rows, no groups). Next longest: forms 3,375 px | Open |
| L | L | "What does this mean?" is a plain link | The project brief calls for an "explain it to me" bubble on every question. No icon, no bubble | Open |
| M | L | Desktop uses a 610 px column in a 1,440 px page | About 415 px empty on each side; 7 short screens leave the lower half empty | Open |
| N | L | Small visual mismatches | Unselected radio buttons are grey in dark mode; the file picker on the save screen is the browser default; button sizes differ between screens | Open |
| O | L | No test asserts the practice stamp on PDF pages | 0 matches for the stamp in `scripts/`. Measured by hand: stamp text on 11 of 11 pages (8 pt, grey, top left) | Open |
| P | L | `verify_polish.py` depends on fixed waits | It crashed at line 226 at load average about 930, because the encrypted save had not finished in 2,500 ms. Result on a quiet machine: unknown | Open |
| Q | L | Docs drift | `CLAUDE.md` lists 6 guards (7 exist) and says to paste output "until GitHub Actions runs here" (it runs); G6 was not marked done; the `verify_forms.py` docstring says a PDF is written to OUT, the code does not write it | G6 fixed here, rest open |
| R | L | Version line | Measured live across the PR 41 deploy: with the update bar showing and the old page still running, the footer already read `0860fe06bf` (the page was opened on `e740e151e5`). `update.js` passes the newest manifest version to `onVersion` before the new worker controls the page | Open |

### Security detail
- Save file: PBKDF2-HMAC-SHA256, 600,000 rounds, random salt, AES-GCM 256, key not extractable,
  additional data binds the format version and round count, passcode normalised with NFKC.
  OWASP gives 600,000 for this function:
  https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- CSP (unchanged): `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'
  blob:; connect-src 'self'; img-src 'self' blob: data:; style-src 'self'; object-src 'none';
  base-uri 'none'; form-action 'none'`. A meta CSP cannot set `frame-ancestors`, which is why
  framing needed the `_headers` file (decision T10).
- Service worker: two caches, `zimplytax-<version>` (60 files) and `zimplytax-vendor` (1 file
  after a W-2 read). No user data is cached.

### Design detail
- Method: headless Chrome over CDP, 14 screens at 375 and 1,440 px in light and dark, seeded with
  a fictional person. A filled combined PDF (fixture `o4-over-cap-with-housing`, 11 pages, 6
  forms) was rendered page by page to PNG.
- Done well: one consistent guide character with a pose per screen; dark mode is a full palette,
  not an inversion; large option cards with a clear selected state; a clear result screen; no
  clipped or overlapping text on any of the 56 screenshots.
- Filled PDF: values sit inside their boxes, right-aligned, in blue; negative amounts and the
  Form 1116 bracket line read correctly; no value overflows a box on the pages viewed (Form 1040
  page 1, Schedule 3, Form 1116 page 2).

### Function on the live site
- Live version equals `main` (checked after each deploy; last: `e740e151e5`).
- Full fictional interview to the PDF with every other host blocked at the resolver: 66 of 66
  checks at 1,440 and 375 px, "4 forms, one file, 349 KB" at both widths, 52 requests, all
  same-origin.
- Offline reload: passes on a profile warmed once online.
- Update flow across a real deploy with answers in memory: measured on the live site across the
  PR 41 deploy (375 px, page opened on `e740e151e5`, one answer in memory). The new manifest
  `0860fe06bf` was live 169 s after the merge; the update bar was shown, the page did not reload,
  1 answer was kept, and "Update now" loaded `0860fe06bf`. See finding R for the version line.

## 4. What was fixed

| PR | Finding | Change | Proof |
|---|---|---|---|
| [33](https://github.com/SamuelLClemens/zimplytax/pull/33) | A | Form 8959 only when required; review flag for a withholding mismatch; new sourced figure | Golden returns f19, f20, f21 |
| [34](https://github.com/SamuelLClemens/zimplytax/pull/34) | C | An update waits for a tap while answers are in memory | `verify_shell.py` 59 of 59 |
| [37](https://github.com/SamuelLClemens/zimplytax/pull/37) | B | Form 2555 line 34 equals line 27 for an employee; the employer housing question removed | Golden returns g4, g6 recomputed, new g8; `verify_forms.py` all pass |
| [38](https://github.com/SamuelLClemens/zimplytax/pull/38) | D, E | CI runs the interview and W-2 tests; `site/_headers`; guard keeps both headers | CI 8 suites green; headers and frame refusal measured live |

Sources for A: https://www.irs.gov/instructions/i8959, https://www.irs.gov/taxtopics/tc560,
https://www.irs.gov/businesses/small-businesses-self-employed/questions-and-answers-for-the-additional-medicare-tax.
Sources for B: https://www.irs.gov/instructions/i2555 (line 34), https://www.irs.gov/publications/p54,
https://www.ecfr.gov/current/title-26/section-1.911-4 (paragraph (d)(2)).

## 5. What remains, and why

- Waits for a sign-off or an owner decision: see section 7.
- Waits for an IRS publication: F3, F9 (2026 Form 1116), F11 (2027 address list), H (2026 Schedule
  8812 instructions; UNVERIFIED until read).
- Owned by another slice: F2 (form-map slice of the master session).
- Engineering backlog, no sign-off needed, listed in `docs/PLAN.md` under "Audit 2026-12-04
  backlog": F, J, K, L, M, N, O, P, Q, R, G, E3, E5, the rest of D.

## 6. Next fix (done in PR 41)

Finding I was the highest open finding that needs no sign-off: it is on the main path (every
person whose file has no Form 1116 saw it) and the cause was a fixed list. PR 41 builds the list
from the forms that are in the file; `verify_interview.py` checks it at both widths (68 of 68).
Checked live after the deploy (`0860fe06bf`, 375 and 1440 px, an invented person): the file held
Form 1040, Schedule 1 and Form 2555, and the list had 4 items and named only Form 2555.
The next one in line is finding F.

## 7. Needs the owner

1. G1 (Omer Hanegbi or Omri Siri, through the owner): disclaimer and refund wording, liability,
   name and trademark, and whether the PDF practice stamp (8 pt, grey, top left of each page) is
   prominent enough. Not answered here.
2. G2 (a tax professional): review of the golden returns, F5 (figures under three sources), F7,
   F8 per-spouse questions, the rest of F4, and U1 to U9.
3. E4: decide the passcode rule (length, or a strength check). The opt-in save is the only place
   answers are stored.
4. E2: decide whether `access-control-allow-origin: *` should be removed with a `_headers` rule.
5. F15: decide whether the app gives exchange-rate help for shekel amounts (needs a sourced rate).
6. Finding H: confirm it may be fixed once the 2026 Schedule 8812 instructions are read, or leave
   it to G2.
