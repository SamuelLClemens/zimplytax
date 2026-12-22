# ZimplyTax DESIGN-MASTER

Consolidated 2026-12-18 from the design sources listed in section 9. Newest source wins where sources disagree (see "Conflicts" at the end of section 9). `docs/DESIGN.md` stays the short agent brief with token line numbers; this file is the merged picture of method, decisions, findings, plan and open items. Nothing was deleted from the sources. Facts not read in a source are labelled ESTIMATED or UNKNOWN.

## 1. Purpose and status

- Project: ZimplyTax, a free, private, offline tax app at https://zimplytax.com/ (static site in `site/`, plain ES modules, no build step). Version 1 user: a US citizen or green card holder who lives in Israel with W-2 wages from a US employer. Tax year 2026, federal only (`CLAUDE.md`).
- Every screen shows "Practice version, not for filing yet" until G1 (legal) and G2 (tax professional) sign off.
- Design status (2026-12-17 second audit, `docs/AUDIT-2026-12-17-b.md`): overall 6.4 of 10 (was 5.9); design group 6.6; UX 5.4; code 7.1; fun and delight 7; psychology 6; C12 "design against the leader" 7.
- The earlier 2026-12-16 design audit scored 16 of 20 and was judged too generous by the 2026-12-17 audit (section 9, Conflicts).
- Shipped design slices: ZT-KEEP, ZT-HONEST, ZT-FIT, ZT-JOY, ZT-START (PRs 106 to 111; `docs/HANDOFF.md`, `docs/PLAN.md`). Tap-width fix F1 and F2 shipped 2026-12-16 (PR 103).
- ZT-CALM and ZT-ONE shipped 2026-12-22; the start-page design loop ZT-DESIGN2 is briefed in the shared plan (section 7).
- Not design, never touched in a design slice: the tax engine (`site/js/tax/`), PDF maps and `site/js/forms/`, `site/forms/`, `site/data/tax-2026.json`, tax figures, tax or legal wording.
- Not audited or UNKNOWN: a real phone, real people, a native Hebrew reader, axe-core, VoiceOver, FreeTaxUSA (blocks automated browsers), Hebrew and RTL appearance, and the six other target languages (not built).

## 2. Brand and visual language

Source of values: `site/css/tokens.css` (never write a new hex, size or radius in `app.css`; add a token first). Detail with line numbers: `docs/DESIGN.md` section 1.

| Area | Decision |
|---|---|
| Look | Register B (owner, 2026-12-18): calm on money and tax screens, playful only on welcome and help (`.hero`). One guide character (the bear), never a second mascot. Light first, dark under `prefers-color-scheme`, both complete. |
| Page and surfaces | `--bg` cream #FFF6E5 (dark #1B1638), `--bg-2` white (dark #262050). Flat surfaces with a 1 px `--line` edge; no hard card shadow (ZT-D4). |
| Text | `--ink` #241E45, `--ink-soft` #57507A (dark #F4F1FF, #C3BCE8). |
| Action colour | One only: `--primary` #5B3CF0 (dark #A898FF). One filled `.btn` per screen; secondary actions are `.ghost` or `.link`. |
| Accents | `--sun`, `--mint`, `--sky`, `--coral` for decoration, progress, highlights. Coral frames (`.alert-box`) only for what the person must do or check; everything else is `.note-box` (sky). |
| Focus | `--focus` #0A84FF (dark #8CC8FF); ring visible on every Tab stop (14 of 14 measured). |
| Type | One family `--font` (ui-rounded, system stack, no web font). Body 17 px, smallest text 13 px, line height 1.5. |
| Spacing, radius, touch | `--sp-1..7` = 4 to 48 px; column `--max` 760 px; radius 10, 18, 28, pill; `--tap` 48 px, every target 44 px or more. |
| Motion | Short and physical, on the welcome and help screens only (guide `bob`, button press); no confetti anywhere (ZT-D4). Any new motion needs a reduced-motion rule. |
| Contrast | 4.5:1 or better on readable text; measured lowest 4.98 light, 6.12 dark. `forced-colors` handled. |
| Copy | Simple enough for a 5-year-old, short sentences, one idea per screen, an "explain it to me" bubble on every question, errors name the problem and the way out. All visible text lives in `site/data/i18n/<lang>.json`, never hard-coded. |
| Languages | Target: English, Spanish, French, German, Russian, Chinese, Arabic (RTL), machine translation flagged. Built today: `en` and `he` only (Hebrew is an unread machine draft behind `?lang=he`, `docs/hebrew.md`). Use logical properties so RTL needs no rewrite. |

Brand non-negotiables (`CLAUDE.md`, `docs/DESIGN.md` section 2):
- Privacy is the product: no outside host, script, font, icon library or analytics; CSP `connect-src 'self'`, no inline scripts; `scripts/check.py` fails on an outside request.
- No em dashes; no real taxpayer data in any screenshot, fixture or test; updates never lose typed input.
- Practice banner stays until G1 and G2.
- Never write tax, legal, disclaimer, liability or refund wording; never promise a refund amount before numbers are in.
- Avoid the generic "vibe-coded" look: a second action colour, gradients, glassy cards, three interchangeable cards, decoration with no job.

## 3. Method

1. Brief first: read `docs/DESIGN.md` and this master before any design slice. A slice names the part it reuses and the leader it models (`design-brief-and-choiceful-libraries` memory note; ESTIMATED, one video source).
2. Leaders as the model (owner rule 2026-12-10, `design-model-best-designed-sites`): study the field leader and general leaders, with three sources for each, and record what was taken and not taken. Patterns only, never brand, art or text.
   - Field leader here: TurboTax, checked against Cash App Taxes and the IRS Free File page (start pages only; their interview screens need an account, so the interview comparison is ESTIMATED). General leader list: `reports/design-leaders-2026-12-10.md` (GOV.UK is the plain-service-page leader there; other entries were not read for tax relevance).
   - Taken: one strong main button above the fold (ours ends at 550 px), a short claim as headline, one question per screen with visible progress, an honest status line (IRS "closed until January 2027" became our banner). Not taken: marketing density and third-party hosts (TurboTax contacted 64 other hosts, ZimplyTax 0).
3. Design loop for every site slice (`reports/design-upgrade-plan-2026-12-18.md` section 3; `design-loop-fresh-critic` memory; the owner approved the plan and first brief, not necessarily every rule):
   - Evidence audit on real screens (CONFIRMED, SUSPECTED, UNTESTED).
   - Three directions from three isolated subagents (Sonnet or Haiku), each a rendered screenshot of the same real page, each naming the leader learned from.
   - Pick by fit to the user's main task; owner desk shows the three pictures with a recommended one.
   - Build the main journey with every state (loading, empty, error, success).
   - A fresh-context critic that did not build it scores the screenshots at 1440 and 375 against the scorecard and answers: "What makes this look machine-made first?" and "Which one change helps the user most?" At most 3 builder and critic rounds.
   - Pass: 85 of 100 or more and no serious fault in the main journey. Weights: finish the task 20, easy to understand 15, looks like itself 15, organised around the user 10, controls and feedback 10, phone 10, accessibility 5, speed 5, trust 5, reliability 5. The score is a working tool, not proof users like it.
   - Record lessons in `docs/DESIGN.md` under "Lessons" (not yet present: section 7, DM-1).
4. Proof on the real screen: headless Chrome over CDP (the browser pane is always hidden), 375 and 1440 px, light and dark, safe-area insets 47 and 34, 320 px, 200% text, keyboard-only run, layout shift under 0.1, 0 sideways scroll. Shell proof `scripts/verify_shell.py`; other `verify_*.py` per slice. Speed claims need 4 or more interleaved runs with a noise figure (A/A noise on this machine is large).
5. Checklist before shipping (`~/Claude Code/docs/DESIGN-CHECKLIST.md`, adapted from public Impeccable references): contrast, spacing, type and line length (65 to 75 characters), one elevation method, one purposeful motion with a useful reduced-motion alternative (not a blanket kill), all states, themed browser surfaces, plain copy, coverage. Audit dimensions scored 0 to 4: accessibility, performance, theming, responsive, integrity; findings tagged P0 to P3. Note: that file's retro cartographic brand lines belong to the Nomadic Almanac; the ZimplyTax brand and `CLAUDE.md` win here.
6. Dependencies: check last release date, licence, weight and a native alternative first; no UI library, icon font, web font, outside component gallery or MCP connector without the owner's decision. Agent suggestions are not evidence. Council skill: not installed (owner decision 2026-12-18).
7. Do per slice: native HTML first (`<dialog>`, `<details>`, `<progress>`, real `<button>`); rebuild `python3 scripts/build-manifest.py` for every shipped file change; run `python3 scripts/check.py` before the PR; one push per finished slice (GitHub Actions budget). Slices touching `site/css/app.css` and `site/asset-manifest.json` are stacked, never parallel (prove with `git merge-tree`).

## 4. Per-screen and feature decisions

| Screen or feature | Decision and status | Source |
|---|---|---|
| Start (welcome) | One h1, one big button, three cards, hero with guide. 80 words in the whole view (74 in the first 812 px), headline 28 px, 0 small targets, 1 host. Open: three interchangeable cards, letters in circles instead of drawn icons, centred headline over left-aligned text, first screen wordy. Target about 50 words (see Conflicts). | `docs/DESIGN-AUDIT-2026-12-16.md` s5-6; `docs/AUDIT-2026-12-17-b.md`; `docs/PLAN.md` ZT-M10 |
| Lost start file | Plain words and "Try again" (`.start-help`). Shipped ZT-START. | `docs/HANDOFF.md`; `scripts/verify_start.py` |
| Interview question | One idea per page, progress "Part N of 5" never goes back, trail with five named stops and a walking guide (`.trail`, `.walker`, `.says`), "explain it to me" bubble, radio-card choices, native inputs restyled, errors in words with recovery. Open: the "?" does not fit its circle at 200% text (`app.css:262`); the W-2 page asks five amounts at once (ZT-ONE); lines run to 86 characters at 1440 px. | `docs/DESIGN.md` s3; `docs/AUDIT-2026-12-17-b.md` |
| Calendar question | 44 px days, native buttons, Sunday first, month above the two buttons so 200% text fits. Open: disabled "Earlier" button 2.09:1 (exempt from WCAG, optional lift to 3:1). | `docs/DESIGN.md` s3; audit F6 |
| Review | No overflow, no unlabelled controls; honest empty state with one button. | audit 12-16 s5 |
| Result | Headline `.big.good/.owe`, `.best-way`, guide band `.stage`. A tie reads "the same amount". Open: confetti falls on an amount to pay (`site/js/screens/result.js:80`), badge on its own line, filing advice differs between screens (counsel). | `docs/DESIGN.md`; `docs/AUDIT-2026-12-17-b.md` |
| Forms | Honest empty state. Open: layout shift 0.109 when the download box appears (over the 0.1 limit); long page (4,104 px). | `docs/AUDIT-2026-12-17-b.md` |
| Save (settings) | Five cards, 2,930 px, 17 targets, 206 words, two near-identical backup cards; browser-default file picker; "Delete everything" looks like any button. Needs the owner's view before a change. | audit F5, F11 |
| Practice banner, top bar, footer, update notice | Banner on every screen; safe-area insets built in; footer links 44 px wide; update notice never reloads over typed input. Footer shows a hash as version (open: a date). | `docs/DESIGN.md` s3 |
| Not found, failed | Friendly h1 and way back; failed screen read in code, covered by `verify_errors.py`. | audit 12-16 s5 |
| Prior-year view (ZT-PRIOR design) | DESIGN ONLY, not built. User brings last year in as the app's own locked backup file first; app keeps values, never documents (no SSN, name, address or bank number kept); every carried value shown with its source and needs the user's yes before use; "Delete this year" and "Delete everything" one tap away. PDF and photo readers come later and are less exact (user checks every number). | `docs/prior-year-design.md` s0, s3, s4 |
| Unlock with Face ID (ZT-UNLOCK design) | DESIGN ONLY. Passkey is an added optional way in; the passcode stays mandatory (recovery, backup file). Offered only where the browser supports PRF; never a fake Face ID prompt. Honest trade shown in plain words (owner decision 1). A Home Screen install is a separate vault. Draft words: "Open with Face ID", "Use your passcode instead". | `docs/unlock-design.md` s0, s7, s8 |
| Hebrew and RTL | Live as a labelled machine draft; dates in Hebrew, Sunday first, no English flash (`js/lang.js`), 728 of 728 keys. Not audited for RTL layout; at least one grammar error seen. | `docs/hebrew.md`; `docs/AUDIT-2026-12-17-b.md` C8 |

What works well (keep): visible focus on all Tab stops; error wording; light and dark complete; zero horizontal overflow on 99 screen states; privacy promise holds in the network log (one host, no beacons); load about 10 times faster than the leaders' start pages (0.5 s median cold load, single noisy machine).

## 5. Open audit findings, ranked

Ranked by user impact, merging `docs/AUDIT-2026-12-16.md` (F-ids), `docs/AUDIT-2026-12-17.md` and `docs/AUDIT-2026-12-17-b.md`. Fixed items are listed last.

1. Confetti on an amount to pay (`result.js:80`), a trust fault. Slice ZT-CALM.
2. Forms page shift 0.109 (over 0.1). ZT-CALM.
3. Save screen too long and repetitive (F5, 2,930 px). Needs owner view. Do last.
4. W-2 page asked five amounts at once while the site claims "easy" (C11). Fixed by ZT-ONE, 2026-12-22.
5. "?" overflows its circle at 200% text (C2). ZT-CALM.
6. Filing advice disagrees between screens ("not for filing" against "sign and mail"). Wording belongs to Omer Hanegbi or Omri Siri (ZT17-4); design only reports it.
7. No automatic draft: after a reload there are still 0 answers; a warning is not a save (C5). Owner decision ZT17-5.
8. Start page: three interchangeable cards, letters in circles (icon style), centred headline over left text (alignment), first screen about 80 words (F, ZT-M10 / ZT-DESIGN2).
9. "Delete everything" looks like an ordinary button (touch feedback). ZT-CALM.
10. Long pages: result 2,484 px, forms 4,104 px, "Next" on the wages page at 1,789 px.
11. Wide screens: 86 characters per line at 1440 px in a 728 px column; target 65 or fewer (F8).
12. 13 hard-coded hex colours in `app.css` (F7: errors, result numbers, on-colour inks); add `--danger`, `--good`, `--warn`, `--on-mint`, `--on-sky` with dark values. No visible change. Shipped 2026-12-22 (DM-TOKENS; 9 hex values were left to replace, not 13).
13. Browser-default file picker (F11).
14. Reduced motion is a blanket kill with no calm cue (F12); add a static "cheer" badge on the result page. The checklist asks for a useful alternative.
15. Footer shows a hash as version; show a date.
16. Console warning `apple-mobile-web-app-capable` deprecated (F9); add `mobile-web-app-capable`.
17. Hebrew: unread machine draft, mixed singular and plural; native reader needed (C8).
18. Priority-low: disabled "Earlier" tint (F6); pdf-lib warnings (F10, note only).

Fixed or retracted: F1 and F2 (tap widths, PR 103); F3 retracted (a measurement artifact, real shift 0.00018); F4 headline balance and confetti kept in the guide band (ZT-HONEST; but see item 1); calendar cut-off at 200% text and 320 px (ZT-FIT); progress total steady (ZT-HONEST); lost start file (ZT-START); keyboard-only run to finished forms passes.

Scores still weakest (not design-only): C10 owner and legal blockers 2, C7 content completeness 4, C8 translations 5, C5 updates and no data loss 6.

## 6. Skills and knowledge learned

- A pass count is not proof: 95 of 95 tests passed in the source video while two real bugs remained. A fresh-context reviewer on real screenshots finds more than the builder (video lesson, ESTIMATED: single source; figures such as 42% and 56% are one-source and unchecked).
- Measurement artifacts: `requestSubmit()` is not user input, so it inflated layout shift to 0.237 (real 0.00018, F3 retracted). Use real mouse clicks or key presses over CDP. The audit driver `extra_driver.py` submits by script, so its per-screen shift numbers are not used. An overflow check misses a calendar cut-off; look at the picture.
- A first reading said two date fields had no focus ring; the picture showed a clear ring. Verify a suspected failure on the real screen before filing it.
- Noise: single speed readings are unreliable on a shared 4-core machine (load 30 to 155). Use interleaved runs and state the noise.
- The "vibe-coded look" cure is a written design system read first, native parts, and being selective with dependencies; React and Tailwind libraries from the video do not fit this no-build static site (`~/Claude Code/reports/ui-libraries-lessons-2026-12-17.md`, one video, ESTIMATED).
- AI-slop tells remaining here: three interchangeable benefit cards, confetti where it is not earned, "easy" next to a five-box page. Already removed: one card style for everything, a bear that never helps (the trail now helps).
- Leaders' start pages measured at 375 px: first-screen words ZimplyTax 74 (80 whole view), TurboTax 43, Cash App Taxes 54, IRS 100; other hosts contacted 0, 64, 9, 7. A form-flow comparison was not possible without an account and is not claimed.
- An earlier audit missed: reload loss, 200% calendar cut-off, Hebrew version, contradictory filing advice, moving total. Lesson: audit two kinds of person and trigger error screens, do not just read the code.
- Carry-forward leaders studied in `docs/prior-year-design.md` s6: TurboTax, H&R Block, TaxAct, FreeTaxUSA, Credit Karma (carry-forward), Bitwarden, 1Password, KeePassXC (local locked vault), Signal (keep almost nothing). Passkey leaders in `docs/unlock-design.md` s3 (not re-read in detail for this master).
- Zimpost folder note from the shared plan: zimpost.com is the `MyDay` personal app, not the Zimbabwe postal service; ZimplyTax only links to it.

## 7. Plan: ordered slices

Status is as read on 2026-12-18 (HANDOFF 2026-12-17, PLAN, shared plan). Check `git fetch` and `gh pr list` before relying on it.

| Order | Id | What | Done when | Status |
|---|---|---|---|---|
| 0 | ZT-KEEP, ZT-HONEST, ZT-FIT, ZT-JOY, ZT-START | Warn before loss, honest progress and sources, large text and Hebrew fit, bear trail, lost start file | Proofs `verify_keep.py`, `verify_honest.py`, `verify_fit.py`, `verify_joy.py`, `verify_start.py` | SHIPPED 2026-12-17 |
| 1 | ZT-CALM | No confetti on an amount to pay; "?" fits its circle at 200% text; forms page shift under 0.1; "Delete everything" looks like a warning; footer shows a date | CI proof: no confetti on an amount to pay, "?" inside its circle at 200% text, forms shift under 0.1 at 375 px, both languages | NEXT (HANDOFF) |
| 2 | ZT-ONE | W-2 page asks one amount at a time | 375 px: one amount per page, result unchanged, proofs green | Shipped 2026-12-22 |
| 3 | ZT-DESIGN2 | Start page through the design loop: replace three benefit cards, drawn self-hosted SVG icons, align headline, about 50 words, 65 or fewer characters per line at 1440 | Critic score 85 of 100; before and after screenshots 375 and 1440, light, dark and Hebrew RTL; measured values; owner desk has before score, three directions, chosen one, final score | Briefed, not started. Waits for or stacks on ZT-CALM and ZT-ONE (shared `app.css` and manifest). Order: fourth site after Zimpost, Mekonging, Better Volunteer (owner, 2026-12-18) |
| 4 | DM-TOKENS (F7) | Add `--danger`, `--good`, `--warn`, `--on-mint`, `--on-sky` with dark values | `app.css` has no hex outside tokens; no visible change | Shipped 2026-12-22 |
| 5 | DM-WIDE (F8) | Cap question text near 65 ch; optional guide and progress beside the form on wide screens | 65 or fewer characters at 1440, measured | Queued |
| 6 | DM-SAVE (F5, F11) | Merge the two backup cards, collapse "Open a backup file" and "Delete everything" under "More", themed file picker | Fewer cards and targets than 5 and 17 measured; owner views first | Queued; owner view required; do last |
| 7 | DM-CALM-2 | F9 meta, F12 static cheer badge for reduced motion, F6 tint | Console clean; calm cue on result | Queued (low) |
| 8 | ZT-SPEED-MEASURE | Slow-phone medians with load under 8, then a dated real-phone check | Medians and noise on record | Open |
| 9 | ZT-HE | Hebrew reader pass and RTL audit; then other languages per owner target | Native reader sign-off; 0 overlaps at 375 RTL | Waits for the owner |
| 10 | ZT-U0 to ZT-U6 | Passkey unlock (U1 ships one release before U2; U2 and U3 Opus high) | Per slice in `docs/PLAN.md` | Designed, not built |
| 11 | ZT-PY2 to ZT-PY7 | Start from last year (PY1 shipped 2026-12-09) | Per slice in `docs/PLAN.md`; PY7 needs an owner choice | Designed, not built |
| 12 | DM-1 | Add a "Lessons" section to `docs/DESIGN.md`; point it to this master | Section present | Queued, docs only; bundle with the next code PR |

Rules for each slice: Sonnet medium unless noted; one branch, never `main`; local guards first, one push (Actions budget); no change to the engine, PDF maps or legal wording; manifest rebuilt.

## 8. Open owner decisions

Tax, legal, disclaimer, refund-wording, consent and contract points go to Omer Hanegbi or Omri Siri. This file gives no tax or legal advice.

- ZT17-4: make filing advice agree on every screen (banner, disclaimer, forms screen). Wording: Omer Hanegbi or Omri Siri.
- ZT17-5: an automatic unencrypted draft on the device (privacy trade against losing answers).
- ZT17-3: uptime check schedule or an outside monitor. Other ZT17 items (ZT17-1 to ZT17-8) are on the owner desk; their text was not read for this master.
- Pick the start-page direction from the three pictures (ZT-DESIGN2).
- Save screen restructure view (F5).
- Hebrew: a native reader, register and wording; other six languages: build or not (unknown cost).
- Unlock design: decision 1, the honest trade that someone with the phone and its passcode could open saved answers (`docs/unlock-design.md`); ZT-U0 needs the owner's devices.
- Prior-year design: choice 2 (a PDF text library only if chosen) and legal points L-PY1 to L-PY5, for Omer Hanegbi or Omri Siri.
- Old address (DNS write, `docs/old-address.md`), `www` redirect, Network Error Logging off, E2 header, HSTS, `security.txt` contact.
- axe-core download (needs a yes) and a VoiceOver pass; five real people try it.
- Deleting branches `feat/zt-hebrew-live`, `feat/15-plan-decisions`, `feat/p3-real-404`: only after the owner's yes (three `og:image` lines are in the backlog).
- Council skill: not installed (decided 2026-12-18).

## 9. Source index

Merged, none deleted or moved. Paths under `~/Claude Code/ZimplyTax/` unless absolute.

Read in full or by relevant part:
- `docs/DESIGN.md` (brief 2026-12-17: tokens, parts, do and do not, leader, gaps)
- `docs/DESIGN-AUDIT-2026-12-16.md` (scores, F1 to F12, leaders table)
- `docs/AUDIT-2026-12-17.md` (design audit, UX audit, top 10; read from the design, UX and fixes parts, not the code and tax-facts sections)
- `docs/AUDIT-2026-12-17-b.md` (second audit, score sheet, layout shift, next fixes)
- `docs/AUDIT-2026-12-09.md` (only grep for design rows: C4 layout and C16 design, both 6, backlog J, L, M, N, K open)
- `docs/prior-year-design.md` (headings, owner words, section 8 and 9; sections 3 to 7 not re-read in detail)
- `docs/unlock-design.md` (headings, plain words, section 8 words, section 11; sections 4 to 7 not re-read in detail)
- `docs/PLAN.md` (grep and sections for ZT-U, ZT-PY, ZT-M10, ZT-CALM, ZT-ONE, backlog) and `docs/HANDOFF.md`
- `CLAUDE.md` (project rules)
- `~/Claude Code/reports/design-upgrade-plan-2026-12-18.md` (sections 1 to 3 start and 5d ZimplyTax brief; the other sites' sections not read)
- `~/Claude Code/reports/design-leaders-2026-12-10.md` (first 40 lines; ZimplyTax-specific parts: none found by grep)
- `~/Claude Code/reports/ui-libraries-lessons-2026-12-17.md`
- `~/Claude Code/docs/DESIGN-CHECKLIST.md`
- Memory notes in `~/.claude/projects/<workspace>/memory/`: `design-brief-and-choiceful-libraries.md`, `design-loop-fresh-critic.md`, `design-model-best-designed-sites.md`

Referenced, not read for this master: `docs/hebrew.md` (first lines only), `docs/proof-m4.md`, `docs/ROUND-2.md`, `docs/SCORE-2026-12-14.md`, `docs/MEASURE-2026-12-15.md`, `docs/audit-shots/` (screenshots), `docs/proof-m2/`, the owner desk files.

### Conflicts and how they were resolved (newest wins)
- First-screen words: 74 (2026-12-14, first 812 px) against 80 (2026-12-16, whole view). Both kept with their scope. Target: PLAN.md says 60 (ZT-M10), the 2026-12-16 audit and the 2026-12-18 brief say about 50. This master uses the newest, about 50.
- Audit generosity: 16 of 20 (2026-12-16) against 6.4 of 10 with listed misses (2026-12-17). Different scales; the 2026-12-17 audit states the earlier was too generous on performance and missed several faults. This master follows the newer.
- Confetti: `docs/DESIGN.md` section 6 marks it FIXED 2026-12-17 (stays in the guide band, headline balanced), but the second audit the same day finds it still falls on an amount to pay. This master treats the confetti-on-amount-to-pay as open (ZT-CALM) and the headline wrap as fixed.
- Colour hierarchy and alignment were "No" in the first 12-17 audit; colour hierarchy became "Yes" in the second; alignment stays "No".
- Layout shift: F3 (0.237) retracted; forms page 0.109 is a different, real finding.
- Hebrew: audited as not covered on 2026-12-16, live and checked for fit on 2026-12-17; RTL appearance remains UNKNOWN.
- DESIGN.md says a Hebrew gap "not audited", the Audit-b says 728 of 728 keys; both true, different scope.
- `docs/DESIGN-CHECKLIST.md` (workspace) describes the Nomadic Almanac brand; ZimplyTax uses only its generic method parts.
