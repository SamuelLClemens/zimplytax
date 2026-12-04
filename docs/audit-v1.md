# Audit of v1 (slice T12, 2026-12-04)

Scope: the first user (US citizen or green card holder living in Israel, W-2 wages, tax year 2026).
Branch `feat/12-audit-v1`, built on `main` at `d5dde14`. Nothing in the engine, the forms or the
shipped site was changed. Every finding is a listed item with a proposed fix. Legal and sign-off
questions (G1, G2) are listed in section 6 and are not answered here; they go to Omer Hanegbi or
Omri Siri. Nothing here is tax or legal advice.

Method note: primary pages were read by web-fetch helper agents on 2026-12-04, and the IRS PDFs
that the fetcher could not decode were saved and read as text on this machine (pypdf). Figures
marked "verbatim" were read in that text. Where a page was only available as a model summary, the
value is labelled "summary" and counts as NOT verbatim.

## 1. What was checked, with measured results

| # | Check | Result |
|---|---|---|
| 1a | Every mapped field exists in the PDFs: `python3 scripts/check_form_maps.py` (pypdf, run without `-I`) | 151 mapped fields, 0 missing, 15 advisory lines (all Form 1116 rows whose printed text is not the line number; see F9) |
| 1b | Printed row label of every mapped line, dumped from the 2026 PDFs and compared with the line the map claims (section 2) | 151 of 151 rows read; 0 mismatches of line number for 1040, Schedules 1, 3, 8812, B and Form 2555; Form 1116 is the 2025 edition |
| 1c | Filled-PDF read-back: `verify_forms.py . OUT` | 34 returns, 2480 field comparisons, ALL PASS |
| 2 | Every figure in `site/data/tax-2026.json` against its source URL (section 3) | 52 figures, 0 without a `source`; 12 distinct URLs; bracket bases recomputed from the rates: 0 mismatches; 48 figures read verbatim in a primary source; 4 not (Tax Table bands, FBAR 2027 dates; F5, U1, U7) |
| 3 | 30 interview questions against the forms they feed (section 4) | all 30 have an explanation and an example; 6 findings (F1, F6 to F8, F13, F14) |
| 4 | Screens at 375 and 1440 px, light and dark: `verify_polish.py` | AS COMMITTED: 346 of 366, 20 FAIL, one cause (F10). With the seed fixed in a scratch copy and `#/forms` and `#/disclaimer` added to the screen list: 406 of 406 PASS (no sideways scroll, taps 44 px or more, contrast, names, focus, Tab order, insets, no console errors) |
| 5a | Privacy: network logs of full runs | polish 54 requests, interview 52, shell 57-check run, W-2 reader 63: every request same-origin. Offline reload and update flow in `verify_shell.py`: 57 of 57 PASS. FULL OFFLINE RUN (scratch copy of `verify_interview.py`: service worker active, server stopped, network emulation off, reload, then the whole interview): the app, interview, review and result work offline at 1440 and 375; making the PDF FAILS offline (F16) |
| 5b | `verify_store.py`, `verify_interview.py site OUT`, `verify_w2.py site OUT` | ALL PASS (the interview run reaches `#/forms` and makes a 4-form, 349 KB PDF on the device) |
| 5c | Guards and golden tests: `check.py`; `jsc -m` on all 8 `scripts/test_*.js` | check.py all ok; all 8 ALL PASS (test_store skips WebCrypto cases under jsc, `verify_store.py` covers them) |
| 6 | Missing forms for this user | section 5 |

Not done: the filled PDFs were read back, not looked at on a rendered screen; the offline run was not repeated after making the forms once online. The filled forms
were not compared field by field against the IRS instructions line text beyond the printed row
label (the instructions for 2026 Form 1040 were not available in readable form, see U1).

## 2. Form lines (item 1)

Printed row labels agree with the mapped line for: Form 1040 lines 1a, 1z, 2b, 8 to 11b, 12e, 12f,
13a, 13b, 14 to 24c, 25a, 25d, 26, 27a, 28 to 37; Schedule 1 lines 8d, 9, 10; Schedule 3 lines 1
and 8; Schedule 8812 lines 1 to 14, 16a to 27 (including the three Yes/No boxes); Schedule B lines
2 and 4 and Part III boxes; Form 2555 lines 19, 24 to 45 (decimal lines 35 and 39). Form 1116 lines
1a to 35 are mapped on the 2025 form.

The 2026 Form 1040 PDF carries lines the engine writes as new 2026 lines (12e standard deduction,
12f, 13a Schedule 1-A, 13b QBI). Form 2555, Schedule B and Schedule 8812 PDFs carry "Created"
footers of 2026 (6/9/26, 8/18/26, 9/18/26). Whether any of them is still a draft is UNKNOWN (U2).

Lines the app never fills (listed to the person on `#/forms`): name, SSN, address, signature,
dependents on page 1; Form 2555 Parts I to V (lines 1 to 18 and 20 to 23); Form 1116 country,
column (j), (k), lines h and i, Part II country and date. See F2 and F3.

## 3. Figures against sources (item 2)

Verbatim reads (text of the PDF or page):

| Group | Count of figures | Verbatim in | Independent sources read | Meets three |
|---|---|---|---|---|
| Standard deduction (5 statuses) | 5 | Rev. Proc. 2025-32 section 4.14 | 2 (Rev. Proc., IRS newsroom page IR-2025-103, headline values) | No |
| Additional standard deduction 1,650 and 2,050 | 2 | Rev. Proc. 2025-32 | 1 | No |
| Brackets (5 tables, 35 rows) | 5 | Rev. Proc. 2025-32 Tables 1 to 4 (QSS is in Table 1) | 2 for Single and MFJ (plus newsroom); 1 for MFS and HOH | No |
| Tax Table bands, upper limit 100,000 | 2 | NOT read (the i1040gi page is the 2025 edition) | 0 for 2026 | No (INFERENCE, as labelled) |
| Child tax credit 2,200 / 500 / 400,000 / 200,000 / 5% / step 1,000 | 6 | 2026 Schedule 8812 PDF lines 5, 7, 9, 11; Rev. Proc. 2025-32 also states the 2,200 maximum (section 24(h)(2) text) | 2 for 2,200; 1 for the rest (the 2025 8812 instructions agree for 2,200, 400,000, 200,000 but are the 2025 edition) | Only 2,200 near three |
| Additional child tax credit 1,700 / 2,500 / 15% / 5,100 | 4 | 2026 Schedule 8812 lines 16b, 19, 20 and the 16b question | 1 (plus 2025 instructions, other edition) | No |
| FEIE maximum 132,900 | 1 | Form 2555 line 37, Notice 2026-25, i2555 page, IRS "figuring" page | 4 | Yes |
| Housing base 21,264 (annual), 58.26 (daily) | 2 | Form 2555 line 32; Notice 2026-25 (annual only) | 2 (annual), 1 (daily) | Annual: No |
| Housing default limit 39,870 / 109.23 | 2 | Notice 2026-25; i2555 line 29b; figuring page | 3 | Yes |
| Israel limits: Tel Aviv 50,800 / 139.18, Jerusalem and West Bank 49,000 / 134.25, Beer Sheva 61,800 / 169.32 | 2 JSON figures, 6 values | Notice 2026-25 table (lines "Israel Beer Sheva", "Israel Jerusalem and West Bank", "Israel Tel Aviv") | 1 | No |
| Physical presence 330 days; 365 days in year | 2 | i2555 Part III and line 16; Form 2555 | 2 | No |
| Additional Medicare 250,000 / 125,000 / 200,000 | 3 | Form 8959, but the 2025 edition (footer "Form 8959 (2025)") | 1, other edition | No |
| Schedule B 1,500 | 1 | 2026 Schedule B PDF | 1 | No |
| Form 8938 abroad and US thresholds (12 figures) | 12 | Instructions for Form 8938 (11/2021 revision, "more than" wording) | 1 | No |
| FBAR 10,000 | 1 | FinCEN page | 1 (plus IRS abroad page names FBAR in the summary) | No |
| FBAR due 2027-04-15 and automatic 2027-10-15 | 2 | FinCEN due-date PDFs (2016 and 2018 notices) state April 15 and the automatic October 15 rule; the 2027 dates are an application of that rule | 2 | No |

Checks that came back clean: all five bracket tables (every threshold and rate) equal the Rev. Proc.
text; every bracket `base` equals the sum of the lower brackets (recomputed, 0 mismatches); the
single and MFJ headline thresholds also match the newsroom page.

Mailing addresses on `#/forms` (Austin, TX 73301-0215 and P.O. Box 1303, Charlotte, NC 28201-1303):
both match the IRS page "International: where to file Form 1040" (page dated 24-Nov-2026; that page
says it applies during calendar year 2025). See F11.

Abroad due date June 15 and the October 15 extension by Form 4868: both match the IRS page for
taxpayers abroad (page dated 20-Oct-2026), read as a summary of the page, not verbatim.

## 4. Interview questions against forms (item 3)

| Question(s) | Type accepted | Feeds | Result |
|---|---|---|---|
| status | choice (5) | 1040 status box, brackets, 8938 and Medicare thresholds | ok |
| taxpayerAge65, taxpayerBlind, spouse* | yes/no | 1040 boxes, line 12e add-on | ok. Spouse questions show only for MFJ, as the engine ignores them otherwise |
| canBeClaimedAsDependent, qualifyingChildren, otherDependents | yes/no, count | 12e limit, Schedule 8812 | ok |
| wages, federalWithholding, SS and Medicare withheld, interest, estimated payments | money (no negatives, 2 decimals) | 1040 lines 1a, 25a, 26, Schedule B, 8812 line 18a, Medicare check | ok. Box 12 and box 3, 5, 7 are not asked (F13) |
| taxHomeForeign, test, usDays, qualifyingDays | yes/no, choice, calendar, count (max 365) | Form 2555 test and days, 8938 abroad flag, 1040 box c1_5 | F6, F7, F8 |
| totalWorkdays, usWorkdays | count (1 to 366; 0 to 366) | split of wages into foreign and US pay (line 19) | F14: no check that US workdays do not exceed all workdays; the engine clamps with `Math.max(0, ...)` |
| claimHousing, housingExpenses, employerProvidedHousing, housingLocation | yes/no, money, choice | Form 2555 lines 28 to 36 | F14: no check that the employer amount does not exceed the total |
| israeliTax, ftcCarryover | money | Form 1116 | ok; amounts are typed in US dollars with no exchange-rate help (F15) |
| accounts | list of name, country, highest balance | FBAR worksheet, 8938 check, Schedule B Part III | ok; unsplit year-end balances are not asked (by design, see `form8938.js`) |
| foreignTrust | yes/no | Schedule B Part III 8 | ok |
| lastState, stateNote | choice, info | warning only | ok |

## 5. Missing forms for this user (item 6)

| Form | State today | Needed when | Proposed |
|---|---|---|---|
| Form 8938 | threshold check and worksheet only; no PDF (no 2026 PDF in `site/forms`, and the app has no account numbers) | foreign assets above the threshold | decision for owner after G2 (already open) |
| FBAR (FinCEN 114) | worksheet only; filed online by the person | accounts above 10,000 in total | keep; link is in place |
| Form 1116 | 2025 edition, labelled draft | credit or carryover | rebuild the map when the 2026 form posts (page checked 2026-12-04: only 2025 listed) |
| Schedule 2 | not produced; 1040 lines 17 and 23 are written from the engine, but the schedule is not attached | any Additional Medicare Tax, any other Schedule 2 tax | F4 |
| Form 8959 | not produced; engine flags `ADDITIONAL_MEDICARE_TAX_NOT_COMPUTED` | Medicare wages above 200,000 (single) | F4 |
| Schedule 1-A | not produced; engine flags and leaves line 13a blank | age 65 or older, tips, overtime | F4 |
| Form 8833 | not produced; trigger UNVERIFIED | treaty-based return position | U3 |
| Form 4868 | guidance only (June 15 automatic) | extension to October 15 | fine as is |
| Form 1040-ES | not produced | estimated tax next year | U4 |
| Form 8862, 8863, 8839 | not produced | only for credits the app does not compute | out of v1 |

## 6. Findings, each with a proposed fix (nothing fixed in this slice)

Severity: H = can make a printed return wrong or mislead; M = gap the person must fill by hand or a
guard that is stale; L = wording or hygiene.

- **F1 (H) Green card holders and the bona fide residence test.** `site/data/interview.json` question `test` offers "I lived in Israel as my real home for the whole year" (value `bfr`) to everyone, and the app never asks whether the person is a citizen or a green card holder. The Form 2555 instructions (i2555, read 2026-12-04) say a US resident alien may use the bona fide residence test only as a citizen or national of a country with a treaty "in effect"; `docs/tax-rules-2026.md` section on tests says the same, and a green card holder who is not a citizen or national of a treaty country does not qualify. Israel being the country of residence does not by itself matter; the nationality does. Measured: no question, no flag, no code path in `feie.js` for citizenship. Proposed fix: ask citizen or green card holder; for a green card holder, ask whether they are a citizen or national of a country that has an income tax treaty with the US (any such country, not only Israel; the list of treaty countries needs a source) and hide `bfr` unless the answer is yes, with golden tests; the legal reading goes to Omer Hanegbi or Omri Siri through G2.
- **F2 (M) Form 2555 Parts I to V are left blank**: the person must write name, address, employer, dates and the day table by hand, although the interview already holds the test, the US days (calendar) and the qualifying days. Proposed fix: map and fill Part III (physical presence: period dates, days in the US, 330-day line) and Part II (bona fide residence dates) from the answers; build the map from the real PDF.
- **F3 (M) Form 1116 columns (j), (k), lines h and i, Part II country and date stay blank** (already in HANDOFF). Proposed fix: after G3 (2026 form), map them; the Israeli tax goes in column (t) already.
- **F4 (H) Three amounts are flagged "not computed" and ship as 0 or blank**: Schedule 1-A (a person aged 65 or older, 1040 line 13a), Additional Medicare Tax (Form 8959 and Schedule 2 line 21, 1040 line 23) and the earned income credit. For a person aged 65 or older the Schedule 1-A deduction could lower the tax and the printed return would overstate it. Trace of the flags (file and line): `reviewChecks` (`site/js/tax/federal.js:248-257`) fires `SCHEDULE_1A_NOT_COMPUTED` for a taxpayer or MFJ spouse aged 65 or older, but its tips and overtime branch reads `x.tipsOrOvertime`, which `readInput` (line 102) takes from `input.qualifiedTipsOrOvertime`; `toOptimizerInput` (`site/js/lib/interview.js:93-110`) never sets it and no question asks, so that branch is dead on the interview path (a W-2 worker with qualified tips or overtime gets no flag). The Additional Medicare check reads `x.medicareWages`, which defaults to `wages` (box 1) at `federal.js:91` because the interview sets no Medicare wages: it fires on box 1 wages, which can be lower than box 5 Medicare wages, so a person whose box 1 is under 200,000 and box 5 is over it gets no flag and a printed 0 on line 23. I did not read the Schedule 1-A amounts: the page the helper tried (`about-schedule-1-a-form-1040`) returned HTTP 404 (U5). Proposed fix: find the correct Schedule 1-A source, read it, and either compute it or make the result screen say "your tax may be lower" next to line 13a.
- **F5 (M) Four figures are not verbatim in a primary source** and several groups have fewer than three independent sources (section 3). Under the owner's pilot rule (fewer than three means UNVERIFIED, not shipped; owner later chose "keep and flag for G2") these stay flagged. New in this audit: the Tax Table bands (2026 table unread, 2025 instructions only), the Additional Medicare figures come from the 2025 Form 8959 (not a 2026 edition), and the Form 8938 thresholds come from the instructions revision dated 11/2021. Proposed fix: G2 confirms each group; add a second source per group where one exists.
- **F6 (M) Physical presence counts every "not in the US" day as a full day abroad.** `toOptimizerInput` (`site/js/lib/interview.js`) sets `fullDaysAbroad = 365 - usDays`, and the calendar asks only for US days. The instructions define a full day as "the 24-hour period that starts at midnight" (i2555, verbatim). By that definition the day of an overnight flight that leaves the US and lands after midnight is neither a US day tapped on the calendar nor a full day abroad if it is a day of travel, so the count can reach 330 wrongly. How the instructions treat time over international waters or travel between two foreign countries was NOT read (U9), so no example beyond the US-departure case is claimed. Proposed fix: read the travel rules, then tell the person which days to tap (or ask a travel-day count) and add a golden test.
- **F16 (H) The forms cannot be made offline until they have been made once online.** Measured with the full offline run: after the service worker was active and the server stopped, `#/forms` says "I could not make the forms: Failed to fetch dynamically imported module .../js/vendor/pdf-lib-1.17.1/pdf-lib.esm.min.js". `site/js/vendor/` is excluded from the precache (`scripts/build-manifest.py` `EXCLUDE_DIR`, `site/sw.js:7-9, 38`: kept after first use). The IRS PDFs and the app are precached; pdf-lib is not. A person who opens the app online, then loses the connection before first making the forms, cannot get the PDF. This contradicts "works offline" for the main deliverable (the privacy promise is not affected). Not tested: the case where the forms were made once online and then offline (the cache rule says it should work). Proposed fix: precache pdf-lib (it is small compared with the 14 MB picture reader; measure its size first), or warm it when the interview reaches the result screen; add this offline check to `verify_interview.py`.
- **F7 (L) The period is always the calendar year** (`periodDays: 365`, `qualifyingDays: 365`). The instructions allow any 12 months in a row, including one that starts in 2025 (verbatim, line 16), which can qualify a person who moved mid-year. This is conservative (it never over-claims). Proposed fix: note it in the explain bubble, or add a period question in a later phase.
- **F8 (M) Married filing jointly: only one test is asked.** There is one `test`, one `taxHomeForeign` and one wage total for both spouses. The engine allows twice the exclusion in a review check (`EXCLUSION_ABOVE_FEIE_MAXIMUM`) but how each spouse's test and wages are split was NOT traced in this audit (U6). Proposed fix: trace `feie.js` for MFJ, then either ask per spouse or limit v1 to single and MFS with a stated warning.
- **F9 (L) check_form_maps advisory lines (15)** are all Form 1116 rows on the 2025 form; they do not point at wrong fields (the row text is a continuation of the line text). Proposed fix: none until the 2026 form posts.
- **F10 (M) `verify_polish.py` is stale**: its seeded person lacks `foreignTrust` (added to the interview by PR 19), so the seed fails with "unknown question foreignTrust" and 20 later checks fail, one cause. Measured: 346 of 366; with `foreignTrust: false` added to the seed, 366 of 366. The script also does not list `#/forms` or `#/disclaimer`; adding them gives 406 of 406. Also none of the verify scripts runs in CI (known). Proposed fix: add the seed key and the two screens to the repo script.
- **F11 (L) Mailing addresses**: the IRS international address page says its addresses apply "during calendar year 2025". The 2026 return is filed in 2027. The UI already says to check against the 2026 Form 1040 instructions. Proposed fix: re-check in January 2027 when the 2026 instructions post.
- **F12 (L) Documentation drift**: `docs/PLAN.md` "Forms v1 handles" lists Schedule 2, which the app does not produce (section 5). Proposed fix: edit that line (a doc change; not made here).
- **F13 (M) Box 12 and boxes 3, 5, 7 of the W-2 are not asked**; they matter for retirement deferrals, Medicare wage and Social Security wage cases. For the first user's basic case this is a gap, not an error. Proposed fix: add after G2 review; box 5 (Medicare wages) is the figure the Additional Medicare check should use; today box 1 stands in for it (see F4).
- **F14 (L) Unvalidated relations between answers**: US workdays may exceed all workdays; employer-provided housing may exceed housing expenses. Proposed fix: validation messages in `validate()` with test cases.
- **F15 (L) Israeli tax and housing costs are typed in US dollars** with no conversion help. Proposed fix: explain bubble with the IRS yearly average exchange rate page, once that page is read and sourced.

## 7. UNVERIFIED (not read, not guessed)

- U1: Instructions for the 2026 Form 1040 and the 2026 Tax Table. The i1040gi page is the 2025 edition and about 186,000 characters of it were not read. The Tax Table figures stay INFERENCE.
- U2: whether the 2026 Form 2555, Schedule 8812 and Schedule B PDFs are final. Footers show "Created 9/18/26", "8/18/26", "6/9/26"; no draft word was found in the extracted text.
- U3: the exact trigger for Form 8833 for a US citizen resident in Israel.
- U4: the Form 1040-ES threshold.
- U5: Schedule 1-A amounts (age 65 or older, tips, overtime, phase-outs). The IRS page tried returned 404.
- U6: how `feie.js` treats a joint return with two spouses.
- U7: whether the FBAR dates for 2026 are repeated verbatim on a 2026 FinCEN page. The 2016 and 2018 FinCEN notices give the April 15 and automatic October 15 rule; the 2027 dates follow from it.
- U9: the physical presence travel rules (international waters, travel between foreign countries); only the full-day definition was read.
- U8: the Notice 2026-25 base housing daily amount 58.26 appears on Form 2555 line 32 only.
- Everything already UNVERIFIED in `docs/tax-rules-2026.md` stays UNVERIFIED (Israeli rates and credits, Article 17 day count, state forms, totalization, qualified alien status).

## 8. Questions for G1 and G2 (listed, not answered)

- G1 (Omer Hanegbi or Omri Siri): disclaimer wording; wording of "lowest tax"; whether the app may tell a green card holder anything about the bona fide residence test (F1).
- G2 (named tax professional, not yet named): the F1 rule for green card holders (treaty-country citizen or national); F4 Schedule 1-A; F5 groups under three sources; F8 joint returns; Form 8833 trigger; filled-form field maps once the 2026 Form 1116 posts.

## 9. Proposed slices

1. T13: F16 (precache or warm pdf-lib, offline check in the verify script), F10 (script fixes), F12 (doc), F14 (validation), F13 questions.
2. T14: F1 and F8 (interview and engine; golden tests; needs G2 on the rule).
3. T15: F2 and F3 (Form 2555 Parts II and III, Form 1116 2026 map).
4. T16: F4 (Schedule 1-A, Form 8959, Schedule 2) after sources are read.

## 10. Status after T13 (2026-12-04, `feat/13-audit-fixes`)
- F16 fixed: `site/sw.js` keeps pdf-lib (0.5 MB) in the `zimplytax-vendor` cache at install. Proof: `verify_interview.py` now goes offline (server stopped, network emulation off) and makes the 4-form PDF: ALL PASS at 1440 and 375.
- F10 fixed: `verify_polish.py` seed has `foreignTrust`, screen list has `#/forms` and `#/disclaimer`: 406 of 406. `verify_shell.py` expects the vendor cache.
- F12 settled by PR 30: Schedule 2 is now produced, so the PLAN line that lists it is correct again and was left as it is.
- F14 fixed: `validate(q, raw, answers)` rejects US workdays above all workdays and employer housing above total housing (2 new checks in `test_interview.js`).
- F1 and F4 (inputs) and F13 (box 5) were shipped meanwhile by PR 27 (citizenship before the residence test, box 5 and tips or overtime questions).
- F8: PR 29 warns when a joint return has a spouse with pay. Asking per spouse is still open.
- F4: PR 30 (T15) computes the Schedule 1-A senior deduction and the Additional Medicare Tax (Form 8959, Schedule 2) and fills those forms. Still flagged, not computed: tips, overtime and car loan interest (Schedule 1-A Parts II to IV) and the earned income credit.
- F6: PR 32 (travel days that are not full days abroad) is open.
- `verify_polish.py` seed also gets the PR 27 answers (`medicareWages`, `qualifiedTipsOrOvertime`, `citizenship`).
- Still open: F2, F3, F5, F6 (PR 32), F7, F8 (per-spouse questions), F9, F11, F15, the rest of F4, and all UNVERIFIED items.
