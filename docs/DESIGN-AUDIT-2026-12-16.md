# ZimplyTax design and UX audit, 2026-12-16 (slice ZT-DESIGN-AUDIT-1)

Read-only. No app code changed. Method: `docs/DESIGN-CHECKLIST.md` of the control room (five dimensions, 0 to 4, findings P0 to P3). Release under test: `main` f7bcad7, version line `c0376832f5`, served locally (`headers_server.py`), headless Chrome over CDP (the browser pane is always hidden). Data: fictional single filer, W-2 wages 120,000, invented bank name; nothing real. No live URL of ZimplyTax was opened (no analytics, no account, no storage write outside the throwaway Chrome profile). Hebrew (`?lang=he`) and RTL were NOT audited (machine draft, owner decision pending).

Not repeated here (settled earlier): 640 layout checks, 240 accessibility-tree checks (`docs/SCORE-2026-12-14.md`), the 375 px calendar and review lengths (`docs/proof-m2/`), first-screen leader table (`docs/proof-m4.md`).

## 1. Scores

| Dimension | Score 0 to 4 | Why, in one line (measured) |
|---|---|---|
| Accessibility | 3 | Contrast, labels, headings, landmarks and focus ring all pass on 33 screen states x 3 setups; two links are narrower than 44 px, motion kill is blanket |
| Performance | 4 | Median cold load 516 ms, first paint 328 ms (5 runs); layout shift 0.0002 over a full walk with real taps (see F3, retracted) |
| Theming and tokens | 3 | Light and dark both hold (min contrast 4.98 and 6.12); 13 hard-coded colours outside `tokens.css`; browser-default file picker |
| Responsive | 3 | 0 horizontal overflow at 375 and 1440; insets handled; 86 characters per line at 1440; two undersized targets |
| Integrity and UX clarity | 3 | One voice, one guide, honest empty and error states, practice banner everywhere; first screen 80 words, save screen is long, prior-year view not built |
| Total | 16 of 20 | "good" band (14 to 17) |

## 2. How it was measured

- Driver: `docs/audit-shots/audit_driver.py` (setups `m375` = 375 x 812 light with safe-area insets 47 top and 34 bottom, `d375` = same in dark, `w1440` = 1440 x 900 light). It walks 15 interview pages, review, result and forms, plus privacy, disclaimer, save, W-2, 404 and the three "no answers yet" states. Raw numbers per screen: `docs/audit-shots/measure-*.json`. Layout-shift probe: `docs/audit-shots/cls_probe.py`.
- Per screen: horizontal overflow (`scrollWidth` vs width), heading order, landmarks, tap targets under 44 px (inline links in running text counted apart), unlabelled fields, text contrast (computed colour against the composited background, 3:1 for large text, 4.5:1 otherwise), keyboard focus (14 real Tab presses, computed outline or shadow on each stop), console and log warnings, layout shift.
- Timing readings are single machine runs: A/A noise on this machine is large (first cold load 4.7 s, next four 78 to 557 ms), so the medians below carry no precision claim.

## 3. Measured results

| Check | 375 light + insets | 375 dark + insets | 1440 light |
|---|---|---|---|
| Screens measured | 33 | 33 | 33 |
| Horizontal overflow | 0 of 33 (scrollWidth 375) | 0 of 33 | 0 of 33 (1440) |
| Lowest text contrast | 4.98 (result page) | 6.12 | 4.98 |
| Text failing AA | 1 (see F6, a disabled button) | 1 (same) | 1 (same) |
| h1 count | 1 on every screen | 1 | 1 |
| Heading level skips | 0 | 0 | 0 |
| Landmarks | 1 main, 1 header, 1 footer everywhere | same | same |
| Unlabelled fields | 0 | 0 | 0 |
| Focus ring on every Tab stop | 14 of 14 on all screens | same | same |
| Targets under 44 px (non-inline) | 2 to 3 per screen (F1, F2) | same | same |
| Targets under 24 px | 0 | 0 | 0 |
| Body font | 17 px, smallest text 13 px | same | same |
| Font families | 1 (ui-rounded, system) | 1 | 1 |
| Console | 1 warning on start (F9); 4 on forms (F10); 0 errors | same | same |
| Line length (estimate, width / 0.5 em) | 31 to 40 characters | same | 66 to 86 characters (F8) |

Safe-area numbers at 375 px (Chrome insets 47 / 34): practice banner top padding 55 px (47 + 8), banner bottom edge 86 px; footer bottom padding 50 px (16 + 34). No fixed bar except the decorative confetti layer. Pass.

Cold load, 5 runs, 375 px: load event 4,710 / 516 / 557 / 233 / 78 ms, median 516 ms; first contentful paint 4,600 / 328 / 868 / 248 / 132 ms, median 328 ms (first run is a cold disk cache, treated as noise). First paint of the start screen caused 0 layout shift. 25 requests, one host.

## 4. Findings

Tag: P0 blocks a task, P1 AA failure, P2 annoyance, P3 polish. No P0 and no P1 found.

| # | Tag | Finding | Measured value and place | Fix direction |
|---|---|---|---|---|
| F1 | P2 FIXED (PR "tap width", 2026-12-16: 0 targets under 44 px on 33 screens at 375) | Language link is narrower than a thumb | "עברית" link 37 x 48 px, in the footer of every screen (target minimum 44 px) | Give `.foot a` a `min-width: var(--tap)` and centre the text |
| F2 | P2 FIXED (same PR) | "Back" link on every question | 40 x 48 px (width below 44) on the 14 question pages | Same: `min-width: var(--tap)` or padding-inline |
| F3 | RETRACTED 2026-12-16 | Footer "jump" on every question change was a measurement artifact. The first run submitted each question with `requestSubmit()`, which Chrome does not treat as user input, so the footer moving with the changing page height (it sits below the content) was counted: cumulative 0.237. Re-run with real mouse clicks over CDP (`Input.dispatchMouseEvent`), where Chrome discounts shifts that follow input: total layout shift 0.00018 for the whole interview. Frame sampling confirms the footer only moves with content height, `main` is never empty during a change. | None needed. Do not fix. |
| F4 | P2 | Result headline reads as three lines with a lone "you" | "About $5,000 back to you" wraps to "you" on its own line at 375 px (`13-result` shot); the confetti also crosses the text for about 3 s | `text-wrap: balance` on the headline; start confetti after the first paint of text or shorten it; it is already hidden under reduced motion |
| F5 | P2 | The save screen is five cards and 2,930 px long | 17 targets, 206 words, two near-identical cards ("Keep this file for next year" and "Download a backup file") (`04-save` shot) | Merge the two backup cards, collapse "Open a backup file" and "Delete everything" under a "More" list; own slice, needs owner view |
| F6 | P3 | "Earlier" calendar button measures 2.09:1 | Disabled state on the first month (`10-q-usDays`); disabled controls are exempt from WCAG 1.4.3, so this is not a failure | Optional: raise the disabled tint to 3:1 so it still reads as a button |
| F7 | P3 | 13 colours are written as hex in `app.css`, not as tokens | `#B3261E`, `#FFB4A9` (errors), `#0B7A55`, `#9A4A00`, `#5FE0B0`, `#FFC27A` (result numbers), `#0F2F25`, `#0F2F45`, `#241E45` (on-colour inks), lines 90, 210, 234, 235, 252, 253, 282, 283, 290 to 292, 299 | Add `--danger`, `--good`, `--warn`, `--on-mint`, `--on-sky` to `tokens.css` with a dark value; one slice, no visual change |
| F8 | P3 | Question lines are wide at 1440 | 86 characters per line (estimate) in the question pages; the column is 728 px inside a 1440 px window (`w1440-10-q-wages`), the rest is empty | Cap question text at about 65 ch; optional: put the guide and progress beside the form on wide screens |
| F9 | P3 | Chrome console warning on the start page | `apple-mobile-web-app-capable` is deprecated, add `mobile-web-app-capable` (in `site/index.html`); 1 warning per load | Add the new meta next to the old one |
| F10 | P3 | pdf-lib warns "Removing XFA form data" 4 times when the forms are made | `#/forms`, console; harmless to the user | Leave, or filter in the driver; note only |
| F11 | P3 | The file picker is the browser default | `Choose File / No file chosen` in the save screen (`04-save` shot), unthemed, against the checklist rule on browser surfaces | Hide the input, style a label button, keep the input focusable |
| F12 | P3 | Reduced motion is a blanket 0.01 ms kill | `site/css/app.css` lines 218 to 223; confetti is hidden and there is no calm alternative cue (the checklist asks for a useful alternative) | Keep the kill, add a static "cheer" badge on the result page |

## 5. States and flows covered

| Flow | Result | Shot |
|---|---|---|
| Start | clear; one h1, big button, first screen 80 words (the 2026-12-14 figure of 74 was the first 812 px; this is the whole view) | `m375-01-welcome`, `w1440-01-welcome`, `d375-01-welcome` |
| Interview, choice question | fine; radio groups named; "Explain it to me" on each | `m375-10-q-status` |
| Interview, typed field with an error | error shown in words with recovery ("Please type a number, like 1200. Type 0 if there is none."), field outlined, 4.5:1 or better | `m375-11-error-wages` |
| Calendar question | works; disabled "Earlier" (F6) | `m375-10-q-usDays` |
| Review, result, forms | no overflow, no unlabelled controls | `m375-12-review`, `m375-13-result`, `m375-14-forms` |
| Empty states | "A few answers are still missing" with one button, same for review and forms; calm | `m375-08-empty-result` |
| Not found | friendly h1, way back | `m375-06-notfound` |
| Settings | the save screen is the settings (F5, F11) | `m375-04-save` |
| Prior-year view | not built (`docs/prior-year-design.md` is design only), so not audited | none |
| Server error screen | `failed.js` was read, not triggered (needs a forced failure; covered by `verify_errors.py`) | none |

Screenshots (all under `docs/audit-shots/`, 15 small JPEGs, 1.4 MB with the data): `m375-01-welcome.jpg`, `m375-04-save.jpg`, `m375-06-notfound.jpg`, `m375-08-empty-result.jpg`, `m375-10-q-status.jpg`, `m375-10-q-usDays.jpg`, `m375-11-error-wages.jpg`, `m375-12-review.jpg`, `m375-13-result.jpg`, `m375-14-forms.jpg`, `d375-01-welcome.jpg`, `d375-13-result.jpg`, `w1440-01-welcome.jpg`, `w1440-10-q-wages.jpg`, `w1440-13-result.jpg`; leaders: `leaders/cashapp-375.png`, `leaders/irsfreefile-375.png` (TurboTax: `docs/proof-m4/turbotax-375.png`).

## 6. Leaders (public pages only, same Chrome, 375 x 812, nothing typed, no sign-in)

| Reading | ZimplyTax | TurboTax (12-14) | Cash App Taxes | IRS Free File page |
|---|---|---|---|---|
| Headline size | 28 px | 32 px | 34.9 px | 40 px |
| Words on first screen | 74 (80 whole view) | 43 | 54 | 100 |
| Small targets on first screen | 0 | 6 | 3 | 13 |
| Hosts contacted | 1 | 64 other | 9 other | 7 other |
| Requests | 25 | 443 | 68 | 42 |
| Load event (machine time) | 0.5 s median | 5.8 s | 8.5 s | 16.1 s |
| Font families | 1 | 2 | 1 | 2 (one an icon font) |

Limit: the leaders' interview and form screens need an account, so a form-flow comparison was NOT possible and is not claimed. Only the start page was compared. FreeTaxUSA is behind a bot check and was not touched.

What was taken, and what is still open:
- Cash App Taxes: one short claim as headline ("file ... for free") and one pill button inside the picture. Take: shorten the lead so the first screen falls to about 50 words (open backlog ZT-M10 target).
- IRS Free File: states plainly at the top that the service is closed until January 2027. Take: the practice banner is already that honest; keep it, and say in one line what the practice version can do today.
- TurboTax: a strong, single main button above the fold. ZimplyTax already matches it (button bottom at 550 px).
- Where ZimplyTax is ahead (measured): no third-party host, 0 small targets on the first screen, one font family, load about 10 times faster.
- Where it is behind: the page is text on a plain cream surface with three cards; no proof of trust a visitor can check (named reviewer, date of the tax rules). That depends on G1 and G2 sign-off, not on design.

## 7. What works well

- 14 of 14 Tab stops show a visible ring on all 33 screens in all three setups; a skip link exists.
- Error text names the problem and the way out, in the guide's voice.
- Light and dark are both complete; no screen needed a special case.
- Zero horizontal overflow on 99 screen states and correct insets with no fixed bars to fight them.
- Privacy promise holds on the page: one host, no beacons in 25 requests.

## 8. Suggested order for the fix slice (for the owner to approve)

1. F1 and F2 target widths (two CSS lines).
2. F7 colour tokens (no visible change, safer dark mode).
3. F4 headline balance and confetti timing.
4. F5 save screen restructure (needs owner view; do last).

Any fix needs `python3 scripts/build-manifest.py` and a CSS-only PR. Tax wording was not touched or judged.
