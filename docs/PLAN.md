# ZimplyTax plan

Started 2026-12-03. Tax year 2026 (returns filed in early 2027). Sourced figures and rules:
`docs/tax-rules-2026.md` (every item is SOURCED, DRAFT or UNVERIFIED).

## Owner answers (2026-12-03)
| Topic | Answer |
|---|---|
| Name | ZimplyTax, shown as "ZimplyTax" in the app. zimplytax.com was unregistered on 2026-12-03; owner buys it later |
| Build | Its own repo and build (this folder), not code inside ZimPost |
| Address | `https://zimplytax.com/` (bought and Active on the Pages project, 2026-12-08; T18). The old `zimplytax.zimpost.com` does not resolve (measured 2026-12-12); ZimPost still links to the old address |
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
- `index.html`, `_headers` (the CSP), `js/app.js` router (at most 300 lines), `js/screens/`, `js/lib/`,
  `js/tax/` (pure engine: no DOM, storage or network), `js/forms/` (field maps, filler),
  `forms/2026/*.pdf`, `data/tax-2026.json` (every figure with a source URL), `data/interview.json`,
  `css/tokens.css` and `css/app.css`, `sw.js` with `asset-manifest.json`, `manifest.webmanifest`.
- Files at most 1,500 lines and 100 KB (`scripts/check.py`); `js/vendor/` exempt.
- CSP (a response header in `site/_headers` since T17b, 2026-12-05; no meta tag): `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:;
  connect-src 'self'; img-src 'self' blob: data:; style-src 'self'; object-src 'none';
  base-uri 'none'; form-action 'none'; frame-ancestors 'none'`. No server functions in this project, so `'self'` has
  nothing to send data to. A guard also fails on `fetch(` to anything but local assets,
  `XMLHttpRequest`, `sendBeacon`, `WebSocket` and `EventSource`.
- OCR: self-hosted Tesseract.js, loaded only when the user picks "take a picture", cached apart from
  the first-load precache. PDF: self-hosted pdf-lib.
- Store: IndexedDB `zimplytax`, schema version and additive migrations, opt-in encrypted save.
- Update delivery: visible version line; update check on return (visibilitychange); "Update ready"
  banner, never an automatic reload while input is unsaved; manifest guard.
- Start address: `https://zimplytax.com/` (since 2026-12-08). The old start address `https://zimplytax.zimpost.com/` no longer resolves; plan was both names on the same Pages project, then the old one redirects. Same project means the move is a setting,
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
| O1 | G2 for now: the owner reviews the golden returns; a visible "estimate, not tax advice" notice stays on the app (owner, 2026-12-04) | No professional is engaged yet. LAUNCH GATE: a paid tax professional (enrolled agent or CPA) checks the app before any public launch |
| O2 | G1 for now: the owner signs legal items; each ships with a visible disclaimer (owner, 2026-12-04) | Owner decision; Claude still gives no legal advice |
| O4 | No practice stamp on the form pages; the practice banner stays on every screen until a professional reviews the site (owner decision, 2026-12-08, not reviewed by a lawyer) | Owner decision; users can print clean forms. See `docs/launch-gate.md` section 7 |
| O3 | Late filing of the 2025 return: later (owner, 2026-12-04) | Finish 2026 first; 2025 needs its own forms, figures and engine data. Backlog entry below |
| T10 | `site/_headers` sends `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer` (audit 2026-12-04, finding E) | Measured live on 2026-12-04: no frame protection, and the header said `strict-origin-when-cross-origin` while the page's meta tag says `no-referrer`. A meta tag cannot forbid framing, so it needs a response header. The CSP itself is unchanged; `scripts/check.py` (network guard) keeps both lines |
| T8 | Private repo for now | Matches ZimPost; making it public later lets anyone check the privacy promise (owner choice) |
| T17 | Scores slice (2026-12-05): `site/_headers` also sends `Strict-Transport-Security` (180 days, this host only), `Permissions-Policy` (camera, microphone, geolocation, payment, usb all off), `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-site` and a header `Content-Security-Policy: frame-ancestors 'none'`. `site/robots.txt` added (allow all, same as before) | Measured live on 2026-12-05 with Lighthouse 13.7: SEO 92 because `/robots.txt` answered with the app page; 3 of 8 security headers present. The page's CSP in the meta tag is unchanged. The header policy has only `frame-ancestors`, which a meta tag cannot carry, and no fetch rule, so worker files (picture reader) are not restricted further. Still open at that time: moving the whole CSP into the header needed a full picture-reader and PDF run first (done, T17b) |
| T17b | The whole CSP moves from the meta tag into the `_headers` header (2026-12-05) | Proof before the move: `verify_w2.py` ALL PASS (picture reader worker, wasm and language data, 69 requests all same-origin, 0 console errors) and `verify_interview.py` ALL PASS (69 checks, combined PDF made offline, 54 requests same-origin) with the exact header and no meta tag, served by `scripts/headers_server.py`. Live check after the deploy is in `docs/HANDOFF.md`. If the live run shows a block, the meta tag comes back and the reason is recorded here |
| T18 | zimplytax.com is the address of the app, not zimplytax.zimpost.com (owner, 2026-12-08). Canonical link, Open Graph URL and image, sitemap and the robots Sitemap line name `https://zimplytax.com/`. The old host keeps serving the app, with no redirect, until a notice has told people to move their save | The domain was bought and is Active on the Pages project (checked 2026-12-08: HTTP 200, the same security headers, real 404). A new host is a new origin: IndexedDB saves do not follow, only the encrypted export file does, so an instant redirect would strand saved answers. Next slice P3b: a one-time notice on the old host (export here, import there), then the redirect; ZimPost's link changes in a ZimPost PR. `www.zimplytax.com` still has no DNS record (owner step). Measured 2026-12-08: `zimplytax.zimpost.com` does not resolve (NXDOMAIN, dig and curl), so P3b cannot answer there until the owner restores that name as a custom domain of the Pages project (desk file, ZT-P3b); `zimpost.com` still links to the old address (ZimPost master's file). `zimplytax.pages.dev` and `zimplytax.com` answer 200 |

## Gates and owner steps
- G1 Legal (Omer Hanegbi or Omri Siri): disclaimer, "maximum refund" wording, liability, name and
  trademark. The practice banner stays until signed.
- G2 Accuracy: a tax professional who serves Americans in Israel reviews the golden fixtures. Interim (O1): the owner reviews them and the app shows an "estimate, not tax advice" notice. LAUNCH GATE: an enrolled agent or CPA signs off before any public launch.
- G3 Final 2026 IRS PDFs: field maps wait for final versions (Form 1116 was still 2025 on 2026-12-03).
- G4 Domain: buy zimplytax.com when ready.
- G5 Cloudflare (DONE 2026-12-04, live at https://zimplytax.zimpost.com/ and zimplytax.pages.dev, version f04c296d24): create the Pages project from this repo (output `site`, no build command) and add
  the custom domain `zimplytax.zimpost.com`. One tiny step per message, with links and field values.
- G6 GitHub Actions on this repo, so guards and golden tests block PRs. DONE: `.github/workflows/guards.yml` runs `check.py` and 8 test files on every PR (measured 2026-12-04, PR 38).

## Status (2026-12-04)
- T1 to T8 merged (PRs 1, 2, 5, 6, 8, 10, 13, and the T8 PR). T7 used the 2026 IRS PDFs that exist (Form 1116 is still 2025). G5 done. T9 polish built (PR for `feat/9-polish`, proof `scripts/verify_polish.py`: 366 checks at 375 and 1440 px, light and dark). T10 launch gate prepared (2026-12-04, `docs/launch-gate.md`): golden suites and guards pass, sourcing audit done, draft disclaimer screen at `#/disclaimer`. G1 and G2 are NOT signed (G2 reviewer to be named; G1 route: owner). The practice banner stays. T11 (2026-12-04, `feat/11-form-gaps`) closed the form gaps from the independent review: 8812 Yes/No boxes, Form 1116 category box and column (t), Form 2555 line 25 blank, zero-line check, zero-credit Form 1116. T12 (2026-12-04, `feat/12-audit-v1`): Phase 0 audit written, `docs/audit-v1.md`, 16 findings (T13 to T16 proposed there), T13 (PR 28) fixed F10, F14, F16; PR 27 shipped F1 and F13; PR 29 the F8 warning; PR 30 (T15) Schedule 1-A senior deduction, Form 8959 and Schedule 2 (F4, which also settled F12). Next: owner picks the finding slice; G1 and G2 still unsigned, banner stays.
- Scheduled task `zimplytax-pull-final-irs-forms` (Mondays, January and February) pulls the final
  IRS PDFs for the tax year into this repo on a branch with a PR. This serves G3 and the yearly refresh.

## Vendored code (self-hosted, `site/js/vendor/`, exempt from size limits)
`scripts/check.py` (check `vendor`) fails if any file differs from the `SHA256SUMS` list kept beside it. The folder is not precached
(`build-manifest.py` skips it); `sw.js` caches it on first use in the cache `zimplytax-vendor`, so the 14 MB reader loads only when a W-2 picture is chosen.
Tesseract.js 7.0.0 (Apache-2.0, npm tarball SHA-256 `9a93bf51c3387f945d10a24bf8b3a4bf2e45c7c7161b8242aafbaf9d3c4b606a`), folder `js/vendor/tesseract-7.0.0/`:
| File | SHA-256 |
|---|---|
| tesseract.min.js | `000c27d9cd0def655f77b36c72a389c0ab13793aa31cb4d7aab56d09c0afbc7e` |
| worker.min.js | `576b7df7e3393e137e51849357c9adb53fe7ac1bb69bfa06cf3d61520f182c6d` |
| core/tesseract-core-lstm.wasm.js (tesseract.js-core 7.0.0, tarball `ba584355515eaff877552022853c0e71f2cb70466e759d1d6940484929718ee0`) | `eef5f8b2f8e20e150680b20adaec4a60babafee3adbe8a94583c81fee46e8680` |
| core/tesseract-core-simd-lstm.wasm.js | `c58b46a4c796c0b8afccf77591d5b875b6896b45d402bbce8caa6f5362447b38` |
| core/tesseract-core-relaxedsimd-lstm.wasm.js | `861a536cf9ef8e63cb644d57bab39c388f37f7d6b6f60024b741c5f6b39a59b3` |
| lang/eng.traineddata.gz (@tesseract.js-data/eng 1.0.0, 4.0.0_best_int, MIT; tarball `c9bddf2e2f0a214ac7918f3f4a3caf45e09ce8674fe26662ae7787ac8927f7bb`) | `45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91` |
pdf-lib 1.17.1 (MIT, npm tarball SHA-1 `9e7dd21261a0c1fb17992580885b39e7d08f451f` as published by the registry, SHA-256 `a7cc1eaf12e41e612a7be581162a63b18118aefc01e90f6a1f35347b1f324a1c`), folder `js/vendor/pdf-lib-1.17.1/`: `pdf-lib.esm.min.js` `72c052d97b4d5d9fa6cdbdcb7ad709f03d4ddb1122390cb3afeba4d88651d969`, `LICENSE.md` `f2c9fc00fdb66eb99ac156ba52d734af66d8d309f65753ae809ad34ee2883bcb`. Loaded only on the forms screen.

IRS PDFs in `site/forms/2026/` (downloaded 2026-12-04 from https://www.irs.gov/pub/irs-pdf/, SHA-256): f1040 `b9c7d6f6027374fdd5dc4688bd9c8b1098084fabe719910aa2607c8e897ee2ef`, f1040s1 `975a0829bf951d2fd8e9120a7e24b795eed4d7651b0fd5969cca2c7188cb62c7`, f1040s3 `86c6d0c15c80a287c61cbc01fa9c15690aaa4bec6f4d5a918eef2c3b1703f92c`, f1040sb `f4b1827b12113dcdc2b5e14181b3c658fa5553a277dea02e5106000b592815af`, f1040s8 (Schedule 8812) `05b96bd809b37cfd0c223ac0909d2d82645eb8bfd6244701189f40ab8a4ab45c`, f2555 `a88984fa3dd5b5846cc446032aaa2e0a6489d5efc8ac63f62632613c7e3d6b11` (all 2026 editions); f1116 `2575162f86c37297265c28d3d23ff1d99e06b2b1aeeadf396f5d6e798a8cffc5` is still the 2025 edition. Note: `f8812.pdf` on irs.gov is the 2011 form; the 2026 Schedule 8812 is `f1040s8.pdf`.

Source of Tesseract: npmjs.org tarballs, downloaded once at build time (not at run time). The reader runs in sparse-text mode (page segmentation 11).
The user confirms every box, so a misread number is caught on the confirm screen.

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

## Audit 2026-12-04 backlog (report: `docs/audit-2026-12-04-full.md`; letters are its findings)
Fixed and merged: A (PR 33), C (PR 34), B (PR 37), D and E in part (PR 38), I (PR 41: the forms screen "left blank" list names only forms that are in the file). Open, no sign-off needed, highest first:
- F (done in ZT-P2, PR pending): a failed screen now shows an honest error screen (`js/screens/failed.js`, text in `js/lib/failure.js`: what failed, answers kept, what to do next, Try again, no raw error text). "Page not here" stays for unknown addresses. Tests: `scripts/test_failure.js` (CI) and the browser proof `scripts/verify_errors.py` (local).
- D rest: `check_form_maps.py` (needs pypdf) and the six `verify_*.py` browser proofs do not run in CI.
- O: superseded by ZT-STAMP (2026-12-08): the stamp is removed and a test asserts it is absent from every page.
- J: money fields show bare digits (120000); the review screen shows $120,000.
- K: measured again 2026-12-16 on `main` (55c17d1, `scripts/measure_flow.py`, one run, invented person): at 375 px the calendar is 1,447 px (was 4,711) and the review 2,100 px (was 4,141), no sideways scroll. The review still has 28 answer rows; whether they are grouped is not checked. Open only for the grouping.
- L: "What does this mean?" is a plain link, not the "explain it to me" bubble of the brief.
- M, N: desktop uses a 610 px column; grey radio buttons in dark mode; default file picker on the save screen; button sizes differ.
- P: `verify_polish.py` uses fixed waits and crashed under heavy load (line 226); wait for the Lock button instead.
- Q (CLAUDE.md line already fixed; check the `verify_forms.py` docstring): `CLAUDE.md` said to paste output "until GitHub Actions runs here"; the `verify_forms.py` docstring names a PDF it does not write.
- R (done in ZT-P6, PR pending): the version line shows the running release (read from the controlling worker's `?v=`), with a short note when a newer one is installing or failed its file check.
- G: DONE (2026-12-15): 365 and 366 are named constants in `site/js/tax/feie.js` (calendar facts, not tax figures, so they stay out of `tax-2026.json`); `THOUSANDTHS` is labelled a rounding scale. Golden tests unchanged and passing.
- E3: unknown paths answer 200 with the app page (see T3/P3 for the real 404).
- E5 (done in ZT-P6, PR pending): the manifest holds the full SHA-256 of every file and of the PDF library; `sw.js` fetches every file, checks its hash and the release id, and stores nothing unless all match. A mismatch refuses the install and the previous copy keeps serving. Tests: `scripts/test_sw_install.js` (CI) and the tamper step in `scripts/verify_shell.py`. Not covered: the picture reader (`js/vendor/tesseract-*`) is cached on first use, not hash-checked.
Open, needs the owner or a source (not built until then):
- H: Schedule 8812 line 21 ignores the Additional Medicare Tax worksheet. UNVERIFIED until the 2026 instructions are read; needs a golden return.
- E4: DONE in ZT-P12 (2026-12-08, owner decision): `MIN_PASSCODE = 12`; older shorter saves still open and are offered a verified change. E2: `access-control-allow-origin: *` from Cloudflare Pages.
- G1: whether the PDF practice stamp (8 pt, grey, top left) is prominent enough. G2: F5, F7, F8 per-spouse questions, the rest of F4, U1 to U9.
- F15: exchange-rate help for shekel amounts (needs a sourced rate).

## Audit 2026-12-08 (report: `/Users/zim/Claude Code/reports/audit-2026-12-08/zimplytax.md`, outside the repo)
Score 6.4 of 10. The findings are an auditor's claims, not yet confirmed. The report's "Plan to 10" has 12 slices, P1 to P12.
- Running 2026-12-08: P2 (honest error screen, backlog F) and P4 (browser proofs and `check_form_maps.py` in CI), each in its own session.
- P1 (Web Analytics off) is an owner step (desk item AU5).
- P3, next after P2 merges: real 404 for unknown paths, a real or removed `sitemap.xml` and `security.txt`, canonical link, share card. Measured live on 2026-12-08: `sitemap.xml` and `security.txt` answer 200 with the app HTML (`text/html`), so they are false passes; `robots.txt` is real.
- P9 shipped 2026-12-08: hourly `uptime` workflow (issue opens on failure, closes on recovery), `scripts/uptime_check.py` with `scripts/test_uptime_check.py` in CI, and `docs/rollback-and-backup.md`. Not exercised for real: the issue open and close calls of the workflow (they need a failing live site), and the Cloudflare rollback and mirror restore steps (written from the dashboard layout, not run).
- P7 shipped 2026-12-08 (sources): 6 groups now have 3 or more sources; Israeli city housing limits and the Tax Table are ESTIMATED (shown on the result screen, flags `HOUSING_CITY_LIMIT_ESTIMATED` and `TAX_TABLE_2026_INFERRED`). Register: `docs/tax-rules-2026.md` section 10. Tests: `scripts/test_sources.js`, `scripts/golden/table-2026.json`. Lifts the ESTIMATED lines: a second source for the city limits, a second 2026 Tax Table publication, or the owner accepting the single primary document (owner desk).
- P5 to P12: see the report's table.
- ZT-12M shipped 2026-12-08 (PR 65): the person picks the 12 months in a row for the physical presence test (audit point L8). Owner decision, not reviewed by a lawyer. See `docs/engine.md` and `docs/tax-rules-2026.md`. UNCONFIRMED and not built: sliding the period up to 35 days (one draft source). Open for a later slice: asking the dates of US trips outside 2026.

## Plain words for the estimate page (ZT-WORDS, 2026-12-08)
Texts only. Nothing is live and no screen changed. The file is `/Users/zim/Claude Code/reports/week-2026-12-08/legal-interview/zt-estimate-page-plain.md` (outside the repo). It holds the estimate and disclaimer texts as they read today, a plain-words version, three draft versions of a line about responsibility, and a list of claims the app cannot back up today.
- Waits for the owner's approval. The responsibility line is a legal item: owner decision, not reviewed by a lawyer. No recommendation is given.
- After approval, a later slice puts the approved texts into `site/data/i18n/en.json` and `site/js/screens/result.js`, with a new manifest.

## Unlock with a passkey (ZT-U), owner idea 2026-12-08
Design: `docs/unlock-design.md` (slice ZT-UNLOCK, design only). Owner's words: "use passcode, face
idea or what ever is the easiest for the user and the most secure as possible for all the most
sesetive info". Plan: keep the passcode (12+ characters) as a mandatory key slot and add up to 5
optional passkey slots that use the WebAuthn PRF extension; no fake Face ID gate. Owner decisions
on the desk (`reports/owner-desk-2026-12-08.md`, "ZimplyTax ZT-UNLOCK"): accept that the phone's own
PIN opens the save, synced passkeys, passcode 15 when this ships, auto-lock time. Build order:
- ZT-U0, device spike (Sonnet, medium; needs the owner's devices). Done when: a table in
  `docs/unlock-design.md` says, per place (iPhone Safari tab, iPhone Home Screen app, Android Chrome,
  Android installed app, Mac Safari and Chrome, Windows Chrome, headless Chrome with the CDP virtual
  authenticator `hasPrf`), whether `create()` plus `get()` returns a 32-byte PRF answer. Uses a
  throwaway test page on a test host, no save data.
- ZT-U1, writer guard (Sonnet, medium; Opus review). Done when: `vault.js` refuses to write over a
  stored record with a higher `v` and shows a reload message, with tests; ships at least one
  release before ZT-U2.
- ZT-U2, envelope v2 with a data key and the passcode slot (Opus, high). Done when: v1 saves and v1
  backup files still open, the first save writes v2, every slot field is tamper-tested, and the
  passcode slot keeps PBKDF2 600,000 and the 12-character rule.
- ZT-U3, passkey slot core (Opus, high). Done when: `js/lib/passkey.js` detects PRF, adds a slot by
  `create()` then `get()`, unwraps with HKDF, removes a slot, caps at 5, uses the exact host as RP ID,
  and `scripts/verify_passkey.py` proves add, open, cancel and remove in CI with the virtual
  authenticator; the net log shows same-origin requests only.
- ZT-U4, screens (Sonnet, medium). Done when: offer, "Open with Face ID", "Use your passcode
  instead", passkey list and the honest PIN line show at 375 and 1440 px, light and dark, and the
  feature is hidden where PRF is missing.
- ZT-U5, new passcode through a passkey, and auto-lock (Sonnet, medium). Done when: a forgotten
  passcode can be replaced after a passkey unlock, and the page locks after the owner's chosen time
  hidden, without losing a pending autosave. Ships only after ZT-U1 has been live for at least 30
  days; the passcode change locks other tabs and re-reads the stored record right before writing
  (`docs/unlock-design.md` 7.5).
- ZT-U6, live check with the owner (Sonnet, medium). Done when: the owner adds and uses Face ID on
  their own iPhone on the live site, in a Safari tab and in the Home Screen app.
- ZT-KEEP (shipped 2026-12-09), keep saves from being deleted (Sonnet, medium; separate from unlock, can go first). Built: `js/lib/keep.js`, the "Keep this file for next year" panel on the save screen, `scripts/test_keep.js`, checks in `scripts/verify_store.py`.
  Found 2026-12-08: Safari may delete a save in a browser tab after 7 days of Safari use without a
  visit (ESTIMATED, `docs/unlock-design.md` F10). Done when: the app calls
  `navigator.storage.persist()` after a save and, in a Safari tab, the save screen suggests adding
  to the Home Screen or keeping a backup file.

## Owner decisions of 2026-12-08 (form 12, ZimplyTax L5, L7, L8, L9)
Recorded from `reports/owner-desk-2026-12-08.md` ("Form 12 again"). Each legal point below is an owner
decision, not reviewed by a lawyer; a legal consultation with Omer Hanegbi or Omri Siri follows at the end.
- **ZT-STAMP (shipped, PR 64).** Remove the practice mark from the pages of the printed
  forms, so users can download and print clean forms. A disclaimer stays on every screen of the site until
  a professional has reviewed it (reading: each screen of the app, not a mark on the printed forms). Owner
  decision, not reviewed by a lawyer.
- **ZT-12M (shipped, PR 65).** For the 12-month rule, the user picks the 12 months in a row;
  the default stays the calendar year. A new interview question and an engine change, with golden tests.
- **ZT-SPOUSE (starts after ZT-12M).** On a joint return, ask each spouse the residence and presence
  questions separately. After ZT-12M because both change the interview and the engine.
- **ZT-PRIOR (this design, then its build slices).** Users bring forms filed in earlier years; the app
  remembers and helps year over year, as secure as possible. Design: `docs/prior-year-design.md`. Build
  slices: section "Last year's forms (ZT-PY)" below.
- **Source bar: 10 independent sources per figure.** Owner's words: "use 10 source verifications". This
  raises the bar for every tax figure and rule in `data/tax-2026.json` and `docs/tax-rules-2026.md` from 3
  to 10 independent sources; a figure below the bar is not shipped as SOURCED. Open question for the legal
  consultation at the end, with no view given here: whether sources can stand in for a professional review.
- **Owner step: turn off the hosting counting setting** (Cloudflare Web Analytics on the Pages project).
  Already tracked as audit P1 and desk item AU5 above; the walkthrough is given by the week master, one
  step at a time. After it, a live check that the beacon script is gone.

## Last year's forms (ZT-PY), owner idea 2026-12-08
Design: `docs/prior-year-design.md` (slice ZT-PRIOR, design only). The app's own encrypted backup file
is the main path across years; PDFs and photos are read on the device only, values are kept (never the
file or identity data), and every carried value needs Keep, Change or Remove. Owner choices on the desk
(`reports/owner-desk-2026-12-08.md`, "ZimplyTax ZT-PRIOR"). Smallest safe slice first:
- ZT-PY1 (DONE 2026-12-09: save screen panel by ZT-KEEP PR 69, forms screen panel by this slice), "Keep this for next year" (Sonnet, medium). Done when: the forms screen offers the existing
  encrypted backup download with a plain "keep this file for next year" line and the passcode reminder,
  no new storage, proven at 375 and 1440 px with a same-origin-only net log.
- ZT-PY2, content schema 2 (Sonnet, medium; Opus review). After ZT-U1 is live; stacked with ZT-U2 (both
  touch `vault.js`). Done when: `MIGRATIONS[1]` adds `taxYear` and `prior: []`, `cleanPrior` allowlists
  every key with tamper tests, schema 1 saves and backup files still open, and the writer guard refuses
  to overwrite a record with a higher content schema (bound into AES-GCM additional data).
- ZT-PY3, "Start from last year" from a backup file (Sonnet, medium). Done when: opening a 2026 backup
  in a fresh save shows the review screen (Keep, Change, Remove per item, "Keep all" only for the app's
  own file if the owner chooses it), only kept items reach the engine, "Delete 2026" works, nothing from
  the file is written outside the ciphertext, proven at 375 and 1440 px.
- ZT-PY4, carry numbers in the engine (Opus, high). Done when: the foreign tax carryover by year and
  category, the Form 2555 history (lines 6a to 6d), last year's total tax and the amount applied to next
  year are in `docs/tax-rules-2026.md` at the owner's source bar, the engine reads and writes them, and
  golden tests cover each.
- ZT-PY5, photo of last year's pages (Sonnet, medium). Done when: the existing on-device photo reader
  reads chosen lines of Form 1040, 1116 and 2555 in a Worker with caps and `terminate()`, every value
  goes through the review screen with its cropped picture, and a fictional test page passes; forms the
  app does not handle are named as a warning.
- ZT-PY6, fillable IRS PDF (Sonnet, medium; Opus review). Done when: an unflattened IRS fillable PDF is
  read with the pinned pdf-lib inside a Worker with size, page and time caps, through a field map per
  edition, with a malformed-file test set (bomb, broken, encrypted) that never hangs the page.
- ZT-PY7, text PDFs from other programs and transcripts (Opus, high; only if the owner picks it in
  choice 2). Done when: a spike proves pdf.js (release 4.2.67 or later, text only, no viewer or
  scripting sandbox) runs under the unchanged CSP with a same-origin-only net log, then the reader is
  self-hosted, SHA-256 pinned, loaded only when used, and fictional PDFs from at least 3 programs pass.

## Harvest 2026-12-12 (slice ZT-P0; the reader's labels were checked against the repository, not trusted)
- nr1 (guide character Zimmy to Zimberly, redraw): NOT open. Built in PR 20 (commit 4c009d7); the name appears in `site/icons/guide*.svg` and the strings files. No row needed.
- u1 (W-2 reading with real skewed photos): OPEN. Only the invented sample `scripts/fixtures/w2-sample.png` is tested. Needs a few photos of a fictional W-2 taken at an angle, never a real one. Backlog.
- u7 (Schedule B lines 8 and 12b): PARTLY. `site/js/forms/fill.js` fills Part III lines 7a, 7b and 8 when answered. No line "12b" was found in the Schedule B map; the harvest source is unclear, so the line number stays UNVERIFIED until read on the real PDF.
- u8 (Form 8812 Yes/No boxes): NOT open. Closed in T11 (see Status above). No row needed.
- u13 (drop the word "practice" from the forms download file name): OPEN. `site/js/screens/forms.js` line 97 still names the file `zimplytax-2026-practice-forms.pdf`. Wording decision belongs with the banner removal (G1; Omer Hanegbi or Omri Siri). Backlog.
- u15 (screen reader check): OPEN. Only a keyboard run exists (ZT-A8). Council slice ZT-P6.
Measured 2026-12-12 by the council: Lighthouse phone 99 and desktop 100 on all four, 8 of 8 headers on zimplytax.com.

## ZT-P3 record (2026-12-12)
- Secret scan over the whole history (all refs, 110 commits, 24,583 added text lines, regexes for cloud keys, GitHub, Slack, Stripe and Google tokens, private keys, JWTs, password-like assignments, SSN-like numbers and non-noreply emails): 0 secrets, 0 personal data. Hits were 5 golden files with the invented `000-00-000x` placeholders and two `git@github.com:OWNER/REPO` placeholders in `docs/rollback-and-backup.md`. Limits: text diffs only (no binaries), heuristic patterns, minified vendor lines over 4,000 characters skipped.
- Cause of the flaky browser proof (found 2026-12-12): the failed CI run of PR 81 (2026-12-11) died in `verify_shell.py` line 111 with `Runtime.evaluate: Inspected target navigated or closed`. The wait helper `CDP.sleep` waits inside the page, and the update step reloads the page while that wait is pending, which cancels it. Reproduced with the same error text by `scripts/test_cdp_sleep.py` (a page that reloads itself): the raw wait raises, the fixed helper finishes the wait outside the page. Fix in `scripts/cdp.py`; the test runs in the `proofs` job. Local repeat runs of `verify_shell.py` (20 each): 20 of 20 passed before the fix and 20 of 20 after, so the race never fired on this fast machine (it needs a slow runner); the evidence is the traceback plus the reproduction, not the rate. Open: whether other proofs also fail from other causes is unknown until a few CI runs pass in a row.
- `guards.yml` now has a `concurrency` block: a new push cancels the older run of the same pull request.

## Later
- ZT-START SHIPPED 2026-12-17: when a start file is lost, the page says so in plain words with a "Try again" button, in both languages, after 8 seconds or at once when only the words are lost. No script and no CSP change. Proof `scripts/verify_start.py`.
- Late-filing support for the 2025 return (owner, 2026-12-04, decision O3): 2025 IRS forms and field maps, 2025 figures and engine data, then the late-filing trigger and penalty screens in `docs/ROADMAP-AFTER-V1.md` Phase 1. Starts after 2026 is finished.
Israeli annual report (Form 1301) with Hebrew; state returns starting with the sticky states;
1040-NR for Israelis who are not US persons; zimplytax.com.
- ZT-STAMP: DONE (2026-12-08, owner decision): grey stamp removed from the form pages; banner stays on every screen. PR 64.
- ZT-SPOUSE shipped 2026-12-08: a joint return asks the spouse the same questions (ids `sp_*`), works out an own Form 2555 for each spouse and one joint Form 1116 (owner decision L9 "Ask each person"). See `docs/tax-rules-2026.md` "Married couples". Backlog F5, F7, F8 (per-spouse questions) are done by this. Open: the joint Form 1116 is ESTIMATED; separate housing computation; spouse who is neither citizen nor green card holder; the W-2 picture button for the spouse; spouse other income; per-spouse tips and overtime.

## Audit 2026-12-09 harvest (slice ZT-AUD-A; plan in `docs/AUDIT-2026-12-09.md`)
Items found in the sessions of this project and in the desk that this file lacked. Each leaves only when it ships or the owner drops it.
- Browser proofs in CI are flaky: on ZT-PY1 (PR 70) two proof steps failed on the first run and passed on a rerun; the cause was not found (slice ZT-A9).
- `verify_store.py` and `verify_polish.py` serve without `_headers`, so the CSP header is not applied to those runs (was only in the handoff; slice ZT-A9).
- `verify_polish.py` uses fixed waits (backlog P); `verify_polish.py` is not in CI (slice ZT-A9).
- The uptime workflow opened and closed a real issue on 2026-12-09 (issue 72, drill record in `docs/rollback-and-backup.md`). The Cloudflare rollback and the mirror restore were written from the dashboard layout and are still not run: they wait for the owner yes (slice ZT-A13 part 2).
- P3b: `zimplytax.zimpost.com` does not resolve (NXDOMAIN on 2026-12-08, `000` on 2026-12-09). The "we moved" notice and redirect wait for an owner DNS step (slice ZT-A4).
- Owner step: add `www.zimplytax.com` as a custom domain of the Pages project (desk).
- `security.txt` is absent (404 is correct) and ships only after `security@` forwarding is proven (slice ZT-A11).
- Source bar of 10 per figure (owner, 2026-12-08): slice ZT-A5 (2026-12-09) counted publishers per figure in `docs/tax-rules-2026.md` section 10.1: 18 of 37 meet it, 19 are ESTIMATED. Open: Opus review of the counts, refresh `sourceStatus` and one source pointer in the JSON (needs a `site/` slice), second sources for the Israeli city limits and the Tax Table rule.
- ZT-WORDS: approved plain-words texts must be put into `en.json` and `result.js` after the owner approves (slice ZT-A3).
- Engine follow-ups from ZT-SPOUSE and ZT-12M: separate housing computation per spouse, spouse who is neither citizen nor green card holder, spouse picture button, spouse other income, per-spouse tips and overtime, trips outside 2026 for the presence test, constants G, backlog H (slice ZT-A15).
- Form 8938 PDF and the final 2026 Form 1116 (G3) are open (slice ZT-A16, waits for the IRS).
- Stale branches and 6 worktrees remain, deletion needs the owner (slice ZT-A10).
- E2 `access-control-allow-origin: *` from Cloudflare Pages is still open (slice ZT-A11).

## Master plan 2026-12-14 (score: `docs/SCORE-2026-12-14.md`; slices ordered by score gain per effort)
Only code the master can ship alone is listed. C5 top, C7, C8 and C10 wait for people (G1, G2, DNS, Hebrew decision) and are on the owner desk.
- ZT-M0: merge PR 81 (update proof for older installed copies). Raises C5 5 to 6, C9 7 to 8.
- ZT-M1: measure C11 and C15 on the real screen (375 px): taps and seconds from landing to the forms, first-60-seconds onboarding, wrong input keeps what was typed, back button and deep link. New `scripts/measure_flow.py` writes figures to `docs/proof-flow.md`. Done when: three dated figures exist and the criteria carry a score. Gain: two UNKNOWN criteria become scored.
- ZT-M2: C6, re-measure calendar and review heights at 375 px with iPhone insets and fix what shows. Done when: both screens fit the figure written in the proof and `verify_polish.py` passes. 7 to 9.
- ZT-M3: C2, screen reader pass (VoiceOver notes by the owner or a scripted accessibility-tree check over every screen) and an axe-equivalent role and name check. Done when: every control has a name in the accessibility tree and the result is recorded. 9 to 10.
- ZT-M4: C12, side-by-side screenshots against a named leader (FreeTaxUSA), ten points scored one by one, fixes for the points missed. Done when: the score file lists ten yes or no lines with screenshot paths.
- ZT-M4: DONE 2026-12-14 (`docs/proof-m4.md`): 9 of 10 against TurboTax (FreeTaxUSA blocked by a bot check, not bypassed). C12 7. Open: ZT-M10, cut the first screen to 60 words (needs shorter text in every language).
- ZT-M5: C4, capture a network log of a full run against the live host (no counter hosts) that shows no Cloudflare beacon. 7 to 9.
- ZT-M6: C13 and C14, count dead code and duplicate blocks, and fuzz every value from the link and storage (`#` parameters, saved JSON) with a test that never crashes the page. 7 to 9.
- ZT-M7: C16, lift the two stale source pointers in `tax-2026.json` (`sourceStatus`, `defaultHousingDaily`) once the owner answers the ZT-A5 desk item.
- ZT-M1: DONE 2026-12-14 (`docs/proof-flow.md`, `scripts/measure_flow.py`). C11 6, C15 6.
- ZT-M8: DONE 2026-12-14 (`docs/proof-flow.md`): 15 screens, 38 taps (was 29 and 65), `page` tag in `interview.json`, C11 8. Original plan: C11 6 to 8. Group the money questions whose usual answer is 0 onto one screen with 0 prefilled and a one-tap "all zero"; target at most 40 taps in the same run. Needs golden and interview proofs to stay green; touches `interview.json`, so check the engine golden tests.
- ZT-M2: DONE 2026-12-14 (`docs/proof-flow.md`): calendar 1,340 px (was 4,711), review 2,040 px (was 4,141), no horizontal scroll, insets clear. C6 7 to 9.
- ZT-M5: DONE 2026-12-14: 49 live requests, all same host, no beacon (`scripts/capture_live_net.py`). C4 7 to 8 (E2 header decision still open for 9).
- ZT-M9 (new): the calendar shows the month of the days just added (today it stays on January). Small UX fix in `site/js/lib/calendar.js`; ships with the next code slice.
- ZT-M6: DONE 2026-12-14 (PR pending): hostile-values test in CI; typed and imported numbers above 100 billion (counts above 100,000) are refused. C14 7 to 8. Open for 9: browser fuzz of `#/...` routes and `?lang=`, dependency audit note, E2 header decision (owner desk). Dead-code and duplicate-block count for C13 still to do.
- ZT-M3: DONE 2026-12-14 (PR pending) as far as code can go: `scripts/verify_a11y_tree.py` in the proofs job, 240 checks, all pass. C2 holds at 9. The last point needs a person with VoiceOver on a phone (owner desk).
- ZT-M9: DONE 2026-12-14 (PR pending): the calendar shows the month of the days just added; checked at 375 and 1440 px in `verify_interview.py`. Dead code count for C13 done (1 function removed).

## Fable plan to 9 and 10 (2026-12-14, copied 2026-12-15)

Written by Fable, 2026-12-14. Sources: `docs/SCORE-2026-12-14.md`, a Sonnet digest of `docs/PLAN.md` (327 lines) on `origin/main`, `status/ZimplyTax.md`, `OWNER-PLAN.md`.
Every "to" value is ESTIMATED until measured on the real screen. Nothing from the current plan is removed: this file reorders and adds.
Legal and tax-practice points are not answered here: they go to Omer Hanegbi or Omri Siri (G1) and to a paid tax professional (G2).
Already merged this week (not planned again): ZT-M0, ZT-M1, ZT-M2, ZT-M3, ZT-M5, ZT-M6 (code part), ZT-M9.

## 1. The 16 criteria

| C | Today | Target | The one cause of the gap |
|---|---|---|---|
| C1 Speed | 10 | 10 | None |
| C2 Accessibility | 9 | 10 | VoiceOver listening test on a phone is an owner step |
| C3 Headers | 10 | 10 | None (HSTS setting to be saved by the owner) |
| C4 Privacy and secrets | 8 | 9 | E2 header decision open |
| C5 Updates, no data loss | 5 (6 after PR 81, ESTIMATED) | 9 | Old address `zimplytax.zimpost.com` has no notice or redirect; no phone proof |
| C6 Layout 375 px | 9 | 9 | None after ZT-M2 |
| C7 Content | 4 | 9 | Practice banner stays until G1 and G2; unlock, prior year and states not built |
| C8 Translations | 4 | 9 | Hebrew is a draft with no native reader |
| C9 Tests and guards | 7 to 8 | 9 | Some checks are not in CI; flaky browser proofs (ZT-A9) |
| C10 Owner and legal | 2 | 9 | About 33 open items; G1, G2, G3 |
| C11 Task flow | 6 | 9 | 29 questions and 65 taps to a result (ZT-M8) |
| C12 Design vs leader | UNKNOWN | 9 | Never compared side by side (ZT-M4, being built) |
| C13 Code quality | 8 | 9 | Eager imports (ZT-A17) |
| C14 Security in depth | 8 | 9 | Route and `?lang` fuzz and dependency note not finished |
| C15 Engagement | 6 | 9 | No reason to return, no reminder |
| C16 Trust and honesty | 7 | 9 | Two ESTIMATED labels and two stale source pointers (ZT-A5) |

## 2. Slices in build order

Model: Sonnet medium unless the row says otherwise. Every slice is proven at 375 px and 1280 px.

| # | Id | What it does | Moves (ESTIMATED) | Done when | Size | Owner |
|---|---|---|---|---|---|---|
| 1 | ZT-M4 (being built) | Screenshots next to FreeTaxUSA, 10 yes or no points, fix every miss | C12 UNKNOWN to 9 | Pairs at 375 px in `docs/`; 10 of 10 | M | no |
| 2 | ZT-M8 | Zero-answer money questions on one screen with "all zero" | C11 6 to 8 | 375 px: result in 40 taps or fewer | M | no |
| 3 | ZT-M10 (new, measuring) | After ZT-M8: taps, seconds, wrong input, Back, deep link; fix audit items J (money fields) and L (explain bubble) | C11 8 to 9 | `docs/MEASURE-<date>.md`; wrong input explains and keeps the value | S | no |
| 4 | ZT-RETURN (new) | "Continue where you stopped" card for a saved return; "add the filing date to your calendar" file; "what changed since your last visit" line | C15 6 to 9 | 375 px: reopen shows the card; the calendar file opens in Calendar; dates carry 3 sources | M | no |
| 5 | ZT-M7 with ZT-A5 | Find sources for `feie.defaultHousingDaily` and the stale `sourceStatus`; else label ESTIMATED (owner answer 2026-12-14) | C16 7 to 9 | Every figure shows its source count or ESTIMATED | S (Opus high review per plan) | no |
| 6 | ZT-M6 rest, E3 | Fuzz `#/` routes and `?lang=`; dependency age note; unknown paths answer 404 | C14 8 to 9 | Fuzz test in CI; `curl` of a wrong path shows 404 | S | no |
| 7 | ZT-HE (new id; owner decision 2026-12-14) | Hebrew goes live as a labelled draft translation (Haiku low for strings) | C8 4 to 6 | 375 px right-to-left: 0 overlaps; the "draft translation" label shows on every screen | M | reader later |
| 8 | ZT-A17, ZT-A9, audit item D rest | Lazy imports; flaky proofs fixed; `check_form_maps` and `verify_*` in CI | C13 8 to 9, C9 8 to 9 | 5 local runs green in a row; CI lists the new checks | M | no |
| 9 | ZT-A4 (P3b) | Notice on the old address and the DNS record prepared; the DNS write is the owner's | C5 6 to 8 | Old address shows the notice and leads to the new one | S | yes: DNS write with a fresh yes |
| 10 | ZT-A11, E2 | `security.txt`; E2 header after the decision | C4 8 to 9 | `curl -I` shows the header | S | yes: E2 decision, mail forward |
| 11 | ZT-PHONE (ZT-M3 rest, u15) | Phone update proof and a VoiceOver run | C5 8 to 9, C2 9 to 10 | Owner answers "worked" | S | yes |
| 12 | ZT-A13 part 2 | Rollback and mirror restore drill | C5 | Drill log dated | S | yes |
| 13 | ZT-WORDS (ZT-A3) | Approved plain-words texts into the app | C16, C10 | Text live matches the approved file | S | yes; responsibility line to counsel |
| 14 | G2, G1, G3 | Tax professional review, legal review, then the practice banner comes off; u13 file name | C7 4 to 8, C10 2 to 9 | Signed review recorded with its date | owner and counsel | yes |
| 15 | ZT-U0 to ZT-U6 | Passkey unlock (U2, U3: Opus high; U1 ships one release before U2) | C7 | Per slice; U6 on the live site | L | U0, U5, U6 |
| 16 | ZT-PY2 to ZT-PY7 | Start from last year (PY4, PY7: Opus high) | C7 8 to 9, C15 | Per slice | L | PY7 choice |
| 17 | ZT-HE2 (new id) | Native reader signs Hebrew | C8 6 to 9 | Signed one-page brief | S | yes: name the reader |
| 18 | Audit backlog K, M, N, P, Q, G constants, H, F15; 2026-12-08 items P3, P5, P6, P8, P10 to P12 | Small fixes, each with its source | C13, C16 | Per item | S each | F15 needs a sourced rate |
| 19 | ZT-12M follow-up, ZT-SPOUSE open items, ZT-A15, ZT-A16, u1, u7 | Engine follow-ups (10-source bar) | C7 | Per item | M | A16 waits for the IRS |
| 20 | ZT-A10, `www.zimplytax.com`, Web Analytics off (P1) | Stale branches, custom domain, analytics off | C4, C10 | Owner approved each | S | yes |
| 21 | Later: O3, Israeli Form 1301, state returns, 1040-NR | Kept | C7 | Not scheduled | L | owner |

## 3. Design leader

FreeTaxUSA (ZT-M4), with TurboTax as the second reference. Take: a section progress bar, one question per screen with "skip, all zero", a running summary of the result, and a clear "what you still owe us" list before the forms.

## 4. Owner list

1. Do the phone update check and the 10-minute VoiceOver run.
2. Make the DNS change for the old address when the notice is ready (a fresh yes at that moment).
3. Save the HSTS setting in Cloudflare; set up the `security@` mail forward; decide the E2 header.
4. Name a native Hebrew reader.
5. Approve the plain-words texts (ZT-WORDS).
6. Choose and pay a tax professional (G2): the launch gate.
7. Test Face ID on your devices (ZT-U0, ZT-U6); pick the auto-lock time.
8. Approve the stale branch list; add `www.zimplytax.com`; turn Web Analytics off.
9. For Omer Hanegbi or Omri Siri: G1 legal review, G3, the responsibility line.

## 5. What cannot reach 9 without people

- C7 and C10: need G1 and G2 (items 6 and 9). Until then the practice banner stays and C7 stays near 5.
- C8: needs item 4; a labelled draft reaches about 6.
- C5: needs items 1 and 2. C4: needs item 3. C2 last point: item 1.

## 6. Build first (nothing needed from the owner)

1. ZT-M8 (ZT-M4 is already being built)
2. ZT-RETURN
3. ZT-M7 with ZT-A5 (then ZT-M6 rest)

Expected average (ESTIMATED): today 6.6 over 15 scored; code only: about 8.0; with every owner and counsel item done: 9.3.

## ZT-RETURN record (2026-12-15)
- DONE: welcome screen shows "Continue where you stopped" when a locked save exists (reads only that a save exists, no passcode, no new storage); after unlock the review screen says when the answers were saved; the result screen offers a calendar file (`site/js/lib/ics.js`) with three all-day dates and a reminder a week before: April 15, June 15 and October 15, 2027, each in `filingDates` of `tax-2026.json` with 3 IRS sources read 2026-12-15 (taxpayers-living-abroad page, Publication 54, and the Form 2555 instructions or the IRS extension page). Proofs: `scripts/test_ics.js`, `scripts/verify_return.py` (both in `guards.yml`). C15 6 to ESTIMATED 8.
- "What changed since your last visit" is shown as the saved date only. A release-change line would need new plain storage of the last release id; held back as a privacy decision for the owner (owner desk).

## ZT-M6 rest record (2026-12-15)
- DONE: `scripts/verify_fuzz.py` (in `guards.yml`): 406 combinations of hostile `?lang=` values and `#/...` routes at 375 px, no script error, heading drawn, no sideways scroll, language only en or he, nothing from the address became markup. Unknown paths answer HTTP 404 live (measured with curl on /nope, /interview/wages, /js/nope.js, /data/x.json). Dependency age note: `docs/dependencies.md`. C14 8 to ESTIMATED 9 (E2 header decision still open for the owner).
- Fixed: a flaky check in `verify_return.py` (the saved-date note was cleared when the review screen rendered twice; it now stays and has an id). It had turned the `main` run of PR 92 red.

## ZT-M10 record (2026-12-15)
- DONE (`docs/MEASURE-2026-12-15.md`): first screen cut from 74 to 58 words (limit 60, checked in CI by `verify_return.py`), welcome screen no longer waits for storage before drawing, audit items J (money fields show 120,000) and L (explain bubble) confirmed already shipped. C11 8 to ESTIMATED 9, C12 point 8 now yes (10 of 10 by the M4 rule).

## ZT-A17 and ZT-A9 record (2026-12-15)
- DONE ZT-A17: `site/js/app.js` loads the interview, review, result, forms, w2, save and disclaimer screens on first visit (dynamic import, `lazy()`); welcome, privacy and failed stay eager. The service worker still stores every file at install, so offline use is unchanged. A failed load shows the existing "something went wrong, retry" screen. Guard `lazy` in `scripts/check.py` fails if a heavy screen is imported at start again. C13 8 to ESTIMATED 9.
- DONE ZT-A9: audit findings above were already fixed (CSP headers on every proof, `verify_polish.py` in CI, wait helper in ZT-P3). New: `verify_i18n.py` and `verify_period.py` run in the `proofs` job. `verify_polish.py` `go()` now waits for a new heading node, because a lazily loaded screen left the old heading on screen and one check ran too early (found on the first run after A17). The 1.0 and 1.5 s waits left in `verify_store.py` and `verify_polish.py` are absence checks (nothing may be written), not races. Local: `verify_polish.py` 5 of 5 ALL PASS in a row, `verify_update.py` 206 of 206 (it timed out once while another proof shared the machine: run proofs one at a time). C9 8 to ESTIMATED 9.

## ZT-A9 addendum (2026-12-15, after PR 96)
- A second session built ZT-A17 and ZT-A9 at the same time (PR 96 merged first). What this adds on top: `#view` carries `data-route` (the address the view was drawn for) and eight proofs (`verify_polish`, `verify_a11y_tree`, `verify_interview`, `verify_store`, `verify_i18n`, `verify_w2`, `verify_spouse`, `verify_period`) wait on it, because "a heading exists" can still be the OLD screen once screens load on demand. `verify_a11y_tree.py` had a varying check count (156 or 162, one run with 1 failure) before and gave 156 in 5 of 5 runs after; `verify_polish.py` 874 of 874 twice.
- `verify_errors.py` (60 of 60) and `verify_estimated.py` (42 of 42) imported a helper from a personal folder on one machine and could not run anywhere else; fixed, and both now run in `guards.yml`. Every `verify_*.py` is now in CI.
- `scripts/measure_modules.py`: script files loaded before the first screen, cold cache at 375 px: 41 on the old build, 14 on the new build (exact count). Quiet machine (load about 6), 5 cold loads, new build: median LCP 440 ms (ESTIMATED lab figure; not compared with the old build on the same quiet machine).
- Not done: "20 CI runs in a row with 0 proof failures" is not measured; a soak needs a stated reason and minutes, held for the owner.

## Design audit 2026-12-16 backlog (report: `docs/DESIGN-AUDIT-2026-12-16.md`, PR 100; no app code changed yet)
Open, no owner needed except F5 (owner view). Each leaves only when it ships (note the PR) or the owner drops it. Suggested order is section 8 of the report.
- F1, F2: the language link (37 x 48 px) and the "Back" link (40 x 48 px) are under 44 px wide; give them `min-width: var(--tap)`.
- F7: 13 colours are hex in `app.css`, not tokens; move them to `tokens.css` (no visible change, safer dark mode).
- F4: the result headline "About $5,000 back to you" leaves "you" alone on a line at 375 px; balance the wrap and time the confetti away from the text.
- F5: the save screen is five cards and 2,930 px; merge the two near-identical cards ("Keep this file for next year", "Download a backup file"). Needs the owner's view; do last.
- F6 (P3): the disabled "Earlier" calendar button is 2.09:1 (exempt from WCAG, optional lift).
- F8 (P3): question lines are 86 characters wide at 1440 px; cap the line length.
- F9 (P3): add `mobile-web-app-capable` next to the deprecated `apple-mobile-web-app-capable` in `site/index.html`.
- F10 (P3): pdf-lib "Removing XFA form data" warnings on the forms screen; harmless, note only.
- F11 (P3): the file picker on the save screen is the browser default; theme it (same area as backlog M, N).
- F12 (P3): reduced motion is a blanket 0.01 ms kill with no calm alternative cue.
- F3 was retracted (measurement artifact, PR 101).

## Audit 2026-12-17: first three slices and backlog (report: `docs/AUDIT-2026-12-17.md`, 5.9 of 10)
Build in this order. None needs the owner, except where a line says so.

### ZT-KEEP: nobody loses answers without a warning (C5, C11, C14, C15)
SHIPPED 2026-12-17. Proof `scripts/verify_keep.py`, rules in `docs/storage.md`.
- The browser asks before a reload or a closed tab when answers exist and are not saved.
- "Save and continue later" on every question page, to `#/save` and back to the same question.
- After a reload with nothing saved, one plain sentence says the answers were not kept and why (privacy).
- `resave()` in `site/js/lib/vault.js` reads the session inside the queued write, so an autosave during a passcode change uses the new key.
- Done when: at 375 px a CDP proof in CI shows the warning after 1 answer, none after a save, the save link on all 15 screens, the sentence after a reload, and the old passcode failing after a change with an autosave running.
- Not in this slice: an automatic draft without a passcode. It touches the privacy promise, so the owner decides (desk ZT17-5).

### ZT-HONEST: progress, result and sources say what is true (C11, C12, C16)
SHIPPED 2026-12-17. Proof `scripts/verify_honest.py`, sources `docs/source-register.json` with the guard `scripts/check_sources.py`.
- Progress reads "Part N of 5" on every page and never goes back.
- Result: a tie is "the same amount", confetti stays in the bear's band, one shared reason with a link to the period question, coral frames only for duties.
- Every figure has 3 publishers or the word ESTIMATED.
- Not in this slice: filing advice and refund wording (counsel, desk ZT17-4).

### ZT-FIT: large text and Hebrew fit (C2, C6, C8)
SHIPPED 2026-12-17. Proof `scripts/verify_fit.py`; `check_i18n.py` fails on an English date in Hebrew text.
- The month sits above "Earlier" and "Later" on a phone; every button stays on the screen at 100 to 200% text.
- The week starts on Sunday in both languages (US and Israel). Dates are in words, in the order of the language.
- `js/lang.js` turns the Hebrew page before the first paint: no English flash. Register and wording wait for the reader.

### Round two: fun 5, psychology 4, order ZT-KEEP, ZT-HONEST, ZT-FIT, ZT-JOY (`docs/ROUND-2.md`)
ZT-JOY SHIPPED 2026-12-17: the bear walks a trail of five named stops, with true praise and help on hard pages. Proof `scripts/verify_joy.py`.

Scored again after these slices: `docs/AUDIT-2026-12-17-b.md`, 6.4 of 10, fun 7, psychology 6. Next: ZT-CALM, ZT-ONE.

### Backlog from this audit
- **ZT-D4 follow-up, editorial headings** (idea, 2026-12-18): a self-hosted serif (EB Garamond, OFL, about 46 KB) for headings and the result amount, system sans for body text, with lining tabular figures; the result notices reduced to one tint; amounts in a right-hand column. Needs a dependency entry in `docs/dependencies.md` and the owner's choice. ZT-D4 shipped the calm register without a font.
- **ZT-SPEED-MEASURE** (C1 slow-phone figure is UNKNOWN): run `docs/audit-shots/2026-12-17/perf_driver.py OUT.json 5` with the machine load under 8, then open the site once on a real phone. Done when: median largest paint and blocking time are on record with the A/B noise figure, and the phone check is dated.
- axe-core run on every screen and one VoiceOver pass (C2 is partly UNKNOWN). Needs a yes to download axe-core.
- **ZT-CALM** DONE 2026-12-22 (`feat/zt-calm`): "?" circle at 200%, steady forms page, delete warning, footer date. Proof `scripts/verify_calm.py`.
- **ZT-DESIGN2 (2026-12-20, PR 126):** start page is a drawn sample form beside the guide, no benefit cards. Critic 78 (page before: 72); the owner chose to ship at 78.
- **ZT-ONE** (second audit): the W-2 page asks one amount at a time.
- `og:image:width` 1200, `og:image:height` 630, `og:image:alt` in `site/index.html` (left over from `feat/p3-real-404`).
- `/.well-known/security.txt` (contact address: owner).
- `scripts/cdp.py`: stop Chrome when it does not answer in time.
- Remove the test-only exports `unmappedLines`, `setStrings`, `readBack`, `memoryBackend`, and the duplicate block in `site/js/tax/optimize.js`.
- `uptime.yml` is hourly on a private repository, runs about twice a day, and stops when the Actions budget is used up: daily, or an outside monitor (desk ZT17-3).
- pdf-lib has had no release since 2021: name a replacement or a fork before the 2027 season.
- Forms page scrolls sideways at 200% text, 375 px (en 433 px, he 404 px).
- `docs/SCORE-2026-12-14.md` adds up wrong: the rows give 112 (7.0), not 108.

## Suggestions saved 2026-12-22 (not decisions)

From a tool and idea review. None is planned. What other apps do, and what each tool sends over the network, is
ESTIMATED. Nothing was installed. Check licence and fit again before using a tool.

- "Gather these papers first" list.
- "Where your federal tax went" receipt.
- "Does this app fit you" screen (as IRS Direct File does).
- "How we got this number": tap a figure to see the steps.
- Proof of mailing note: date and tracking number, saved only if chosen.
- Read the question aloud, local device voice only.
- Tools: Tax-Calculator (CC0, second opinion on test figures, check it covers the forms). Study only: IRS Direct File (CC0).
- A plain "What leaves your device" table.
- A "Report a wrong fact" button (to a dedicated address, never a personal one).

Already covered elsewhere: PDF.js, and the "what changed since your last visit" line.
