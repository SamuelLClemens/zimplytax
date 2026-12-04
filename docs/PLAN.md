# ZimplyTax plan

Started 2026-12-03. Tax year 2026 (returns filed in early 2027). Sourced figures and rules:
`docs/tax-rules-2026.md` (every item is SOURCED, DRAFT or UNVERIFIED).

## Owner answers (2026-12-03)
| Topic | Answer |
|---|---|
| Name | ZimplyTax, shown as "ZimplyTax" in the app. zimplytax.com was unregistered on 2026-12-03; owner buys it later |
| Build | Its own repo and build (this folder), not code inside ZimPost |
| Address | `https://zimplytax.zimpost.com/` until zimplytax.com is bought; ZimPost links to it |
| First user | US citizen or green card holder living in Israel, W-2 from a US employer |
| Work place | Both: fully remote from Israel, and partly in the US (days split) |
| Israeli return | Later version |
| States | None in v1 (first state is Florida, no income tax). The app checks the last US state and warns for states that keep taxing people abroad (CA, NY, VA, SC, NM) |
| Saving | Opt-in, passcode-locked, on the device only; one-tap delete |
| Look | Bright and playful: guide character, big buttons, soft colours, small celebrations, light and dark |
| Language | English in v1; strings in `data/i18n/en.json` so Hebrew can follow |
| Visibility | Live now with a "Practice version, not for filing yet" banner until G1 and G2 are signed |

## Goals
1. One interview produces every federal form this user needs, filled in.
2. The lowest legal US tax: compare FEIE, FTC, and FEIE plus FTC, pick the best, explain why.
3. Private: works offline, nothing about the return leaves the device, provable from the network log.
4. Anyone can answer: every question has a plain-words explanation and an example.
5. Accurate: golden tests on hand-checked fictional returns; every figure sourced.

## Out of scope for v1
Israeli annual report (Form 1301), state returns (warning only), 1040-NR, self-employment,
rental and investment income beyond simple bank interest, e-file of any kind, filing FBAR.

## Forms v1 handles (detail in `docs/tax-rules-2026.md`)
Form 1040, Schedules 1, 2, 3 and B (Part III foreign accounts), Form 2555, Form 1116, Form 8938
(abroad thresholds), Schedule 8812 where children qualify, Form 4868 guidance (June 15 automatic
extension abroad). FBAR: a filled worksheet of the values plus the link to file online.

## Architecture
- Plain ES modules, no build step. Cloudflare Pages publishes `site/` only; docs and scripts stay
  outside it (same pattern as ZimPost). Paths below are inside `site/`.
- `index.html` (CSP meta), `js/app.js` router (at most 300 lines), `js/screens/`, `js/lib/`,
  `js/tax/` (pure engine: no DOM, storage or network), `js/forms/` (field maps, filler),
  `forms/2026/*.pdf`, `data/tax-2026.json` (every figure with a source URL), `data/interview.json`,
  `css/tokens.css` and `css/app.css`, `sw.js` with `asset-manifest.json`, `manifest.webmanifest`.
- Files at most 1,500 lines and 100 KB (`scripts/check.py`); `js/vendor/` exempt.
- CSP: `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:;
  connect-src 'self'; img-src 'self' blob: data:; style-src 'self'; object-src 'none';
  base-uri 'none'; form-action 'none'`. No server functions in this project, so `'self'` has
  nothing to send data to. A guard also fails on `fetch(` to anything but local assets,
  `XMLHttpRequest`, `sendBeacon`, `WebSocket` and `EventSource`.
- OCR: self-hosted Tesseract.js, loaded only when the user picks "take a picture", cached apart from
  the first-load precache. PDF: self-hosted pdf-lib.
- Store: IndexedDB `zimplytax`, schema version and additive migrations, opt-in encrypted save.
- Update delivery: visible version line; update check on return (visibilitychange); "Update ready"
  banner, never an automatic reload while input is unsaved; manifest guard.
- Start addresses: `https://zimplytax.zimpost.com/`. When zimplytax.com is added, both names point
  at the same Pages project, then the old one redirects. Same project means the move is a setting,
  but a new name is a new origin: saved answers move with the encrypted export file (slice T8).

## Decisions
| # | Decision | Reason |
|---|---|---|
| T1 | Own repo and Cloudflare Pages project at zimplytax.zimpost.com (owner, 2026-12-03) | Own build; own origin walls tax data off from ZimPost; the later move is one setting |
| T2 | No e-file, print, sign and mail | E-file needs IRS authorized provider status and a server |
| T3 | Opt-in encrypted save (WebCrypto AES-GCM, PBKDF2) | Reconciles "nothing saved" with "never lose input" |
| T4 | FBAR values only | FinCEN accepts FBAR online only (BSA E-Filing) |
| T5 | No analytics, no server functions | No data collection; nothing to leak to |
| T6 | Engine figures only from `data/tax-2026.json`, each with a source URL | Accuracy; yearly updates touch data, not code |
| T7 | Live now with a practice banner until G1 and G2 (owner, 2026-12-03) | Visible early, but unreviewed output is not filed |
| T9 | Pilot before any lawyer or tax professional (owner, 2026-12-04) | No reviewer exists yet. Every rule needs several cited primary sources; anything with fewer stays UNVERIFIED and is not shipped. The practice banner stays; G1 (Omer Hanegbi or Omri Siri) comes after the pilot |
| T8 | Private repo for now | Matches ZimPost; making it public later lets anyone check the privacy promise (owner choice) |

## Gates and owner steps
- G1 Legal (Omer Hanegbi or Omri Siri): disclaimer, "maximum refund" wording, liability, name and
  trademark. The practice banner stays until signed.
- G2 Accuracy: a tax professional who serves Americans in Israel reviews the golden fixtures.
- G3 Final 2026 IRS PDFs: field maps wait for final versions (Form 1116 was still 2025 on 2026-12-03).
- G4 Domain: buy zimplytax.com when ready.
- G5 Cloudflare (DONE 2026-12-04, live at https://zimplytax.zimpost.com/ and zimplytax.pages.dev, version f04c296d24): create the Pages project from this repo (output `site`, no build command) and add
  the custom domain `zimplytax.zimpost.com`. One tiny step per message, with links and field values.
- G6 GitHub Actions on this repo, so guards and golden tests block PRs.

## Status (2026-12-04)
- T1 to T4 merged (PRs 1, 2, 5, 6). G5 done. T5 interview in PR (feat/5-interview). Next: T6.
- Scheduled task `zimplytax-pull-final-irs-forms` (Mondays, January and February) pulls the final
  IRS PDFs for the tax year into this repo on a branch with a PR. This serves G3 and the yearly refresh.

## Slice roadmap (one slice per session in `/Users/zim/Claude Code/ZimplyTax`, branch `feat/<n>-<name>`)
Each slice: guards green, done criterion shown on the real screen (headless Chrome over CDP at 375
and 1440) or in test output, PR, then `/handoff`.

- **T1 Skeleton that deploys (Sonnet).** `site/` with index.html (CSP), tokens, router, welcome
  screen with a guide character, "ZimplyTax" name, version line, practice banner, sw.js and
  manifest, update banner; network guard in `scripts/check.py`; G5 walkthrough; the ZimPost link
  (one line, in a ZimPost PR). Done: live at zimplytax.zimpost.com, offline reload works, network
  log same-origin only, guard fails on a planted outside fetch.
- **T2 Tax data and core engine (Opus).** First resolve every UNVERIFIED item the engine needs
  (Foreign Earned Income Tax Worksheet, Schedule 8812, SALT cap, Article 17(2), totalization, FBAR
  due date) from irs.gov or the statute. `data/tax-2026.json`, `js/tax/federal.js`,
  `scripts/test_engine.js`. Done: 6 golden fictional returns match hand calculations to the dollar.
- **T3 FEIE, Form 2555 (Opus).** Bona fide residence and 330-day tests, US-day wage allocation,
  housing exclusion with Israel city limits, stacking. Done: golden returns for remote-only,
  partly-US and failed-test cases.
- **T4 FTC, Form 1116, optimizer (Opus).** Israeli tax input, carryovers, ACTC interaction,
  `js/tax/optimize.js` with a plain explanation. Done: golden returns where each method wins.
- **T5 Interview (Sonnet).** `data/interview.json` graph with `showIf`, explain bubbles, examples,
  progress, back and edit, day-counter calendar, bank account list, last-state check. Done: a
  fictional user answers everything and sees the result, 375 and 1440.
- **T6 W-2 photo (Sonnet).** Tesseract.js, lazy, confirm screen per box, manual fallback. Done: a
  fictional sample W-2 image fills the boxes; no outside host in the network log.
- **T7 Filled forms (Sonnet, needs G3).** pdf-lib, field maps from the final PDFs, one combined
  PDF, mailing instructions (Austin address, signatures, June 15), FBAR worksheet. Done: PDF field
  read-back equals the engine for every golden return.
- **T8 Encrypted save, export and import (Sonnet; Opus reviews the crypto).** Done: save, close,
  restore; wrong passcode fails safely; export imports on a fresh profile.
- **T9 Fun and polish (Sonnet).** Celebrations, character moods, dark mode, accessibility, safe
  areas, reduced motion.
- **T10 Accuracy and launch gate (Opus).** G1 and G2 signed, disclaimer screen, banner removed.

## Later
Israeli annual report (Form 1301) with Hebrew; state returns starting with the sticky states;
1040-NR for Israelis who are not US persons; zimplytax.com.
