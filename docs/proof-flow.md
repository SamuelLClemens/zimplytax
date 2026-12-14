# Proof ZT-M1: task flow on a phone (2026-12-14)

Script: `python3 -I scripts/measure_flow.py site OUT` (tool sandbox off). Local server with the real headers, Chrome 375 x 812 mobile emulation, an invented person (single, W-2 120,000 US dollars, lives in Israel, one fictional bank account). Tap rule is written at the top of the script. The time is machine time, not a human duration.

| Measure | Value |
|---|---|
| First screen drawn | 378 ms, one button ("Let's start"), practice banner visible |
| Taps from landing to the first question | 1 (63 ms) |
| Questions answered in the full run | 29 |
| Typed fields (numbers) | 18 |
| Taps from landing to the downloaded forms | 65 (counted by the rule, ESTIMATED to within a few taps because the calendar and accounts screens count three taps each) |
| Machine time, landing to forms ready | 4.9 s |
| Wrong input ("abc" in wages) | explains in words ("Please type a number, like 1200. Type 0 if there is none.") and keeps the typed text |
| Cold deep link `#/interview/wages` | stays on that question |
| Back | proven in `verify_interview.py` (every CI run) |

Reading: the app adds no waiting; the cost is the number of questions. Many typed answers are "0". That is the lever for C11 (slice ZT-M8: let a group of money questions with a zero default share one screen).

## ZT-M2: page heights at 375 px with iPhone insets (2026-12-14)
Same script, with `Emulation.setSafeAreaInsetsOverride` top 47, bottom 34. Screenshots: `docs/proof-m2/calendar-375.jpg`, `docs/proof-m2/review-375.jpg`.

| Screen | Height now | Before ZT-A1 (council, 2026-12-12) | Horizontal scroll |
|---|---|---|---|
| Calendar question (11 days added) | 1,340 px | 4,711 px | none (scrollWidth 375) |
| Review (28 answers) | 2,040 px | 4,141 px | none (scrollWidth 375) |

Read on the screenshots: banner clears the top inset, the Next button and the footer are reachable, rows are at least 44 px. One small finding: after "Add these days" the month grid stays on January 2026 while the days added are in March, so the person has to press "Later" to see them (backlog ZT-M9, calendar jumps to the month just added).

## ZT-M5: network log of the live site (2026-12-14)
`python3 -I scripts/capture_live_net.py https://zimplytax.com OUT`: cache disabled, 375 px, page load, 3 s wait, first question opened. 49 requests, all to `zimplytax.com` (the page, 42 module and data files, the manifest); no other host; the page HTML contains no analytics beacon reference (also `curl`: 0 hits). This is the network capture that C4 lacked for "Web Analytics off".

## ZT-M8: shorter run (2026-12-14)
`python3 -I scripts/measure_flow.py site OUT` after the change, same invented person, same tap rule, plus one line of the rule: several questions can share one screen; a tap is counted for each field or choice that has to change, a prefilled usual answer that is kept costs none, and Next is one tap.

| Measure | Before | After |
|---|---|---|
| Screens (questions asked) in the full run | 29 | 15 |
| Typed fields that needed a tap | 18 | 10 |
| Taps from landing to the downloaded forms | 65 | 38 |
| Review page rows (answers kept) | 28 | 28 |

How: `site/data/interview.json` marks questions with `page` (me, w2, extra, days, israel); consecutive visible questions with the same tag share one screen (`pages()` in `site/js/lib/interview.js`). Questions whose usual answer is 0 or no carry `prefill`, shown filled in, so a person who agrees only taps Next. Every question is still stored under its own id, so the engine, the review screen, saved files and the golden tests are unchanged. Spouse questions stay one per screen. Proofs updated for shared pages: `fill_members` in `scripts/cdp.py`; `verify_period.py`, `verify_polish.py` (keyboard walk covers every field of a page), `verify_a11y_tree.py` (156 checks, fewer screens), `verify_interview.py`, `verify_spouse.py`, `test_interview.js` (pages). Local: check.py, jsc tests, verify_interview ALL PASS, verify_shell 93 of 93, verify_update 206 of 206, verify_polish 874 of 874, verify_a11y_tree, verify_period, verify_spouse, verify_w2, verify_store, verify_forms all pass.
Risk to know: a prefilled "No" or "0" can be left unchecked by a person who skims; the title of every field is shown and each has its own "Explain it to me".
