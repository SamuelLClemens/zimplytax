# T10 launch gate: sourcing audit and sign-off checklist (2026-12-04)

Status: the practice banner STAYS on every screen. It comes off only when the owner records G1 and G2 in
`docs/PLAN.md`. The grey practice stamp on the pages of the filled form files is removed (decision of 2026-12-08, section 7). Nothing here is legal or tax advice. Legal, disclaimer, liability, refund-promise
and trademark questions go to Omer Hanegbi or Omri Siri.

## 1. Test results (this session, branch `feat/10-launch-gate`)
- `jsc -m` test_engine, test_feie, test_optimize, test_interview, test_w2, test_store: ALL PASS
  (test_store skips the WebCrypto cases under jsc; `verify_store.py` runs them in Chrome).
- `python3 scripts/check.py`: parse, size, bytes, manifest, network, dashes, vendor all ok.

## 2. Sourcing audit of `site/data/tax-2026.json`
Method: a script read every figure. 46 figures at audit time (Form 8938 entries added by PR 17 after the audit are not yet in this audit; G2 should include them), 0 without a `source` URL, all 12 distinct source
URLs also appear in `docs/tax-rules-2026.md`. Independent source count below is what the rules doc
cites for that group (distinct documents; an IRB page and its PDF count once). This audit did NOT
re-fetch the pages; it checks the file against the research doc.

Pilot rule (owner, 2026-12-04): fewer than three independent sources means UNVERIFIED, not shipped.

| Group | JSON source | Independent sources in the doc | Meets three |
|---|---|---|---|
| Standard deduction, aged or blind add-ons | Rev. Proc. 2025-32 | 2 (Rev. Proc. 2025-32, IRS inflation newsroom page) | No |
| Tax brackets | Rev. Proc. 2025-32 | 1 plus a Tax Table consistency test against 2025 | No |
| Tax Table bands (2026 table not published) | 2025 Form 1040 instructions | 1; labelled INFERENCE | No |
| Child tax credit amounts and phase-out | 2026 Schedule 8812 | 3 (Rev. Proc. 2025-32, Schedule 8812, 8812 instructions) | Yes |
| Additional child tax credit | 2026 Schedule 8812 | 3 (same) | Yes |
| FEIE maximum $132,900 | Form 2555 | 4 (FEIE page, 2555 instructions, Notice 2026-25, Form 2555) | Yes |
| Housing base and default limits, Israeli city limits | Notice 2026-25 | 1 to 2 (Notice 2026-25, Form 2555 for the daily base) | No |
| Physical presence 330 days | 2555 instructions | 3 (2555 instructions, Publication 54, 8938 instructions) | Yes |
| Schedule B $1,500 | Schedule B | 1 | No |
| Additional Medicare thresholds | Form 8959 (2025) | 1; 2025 form | No |
| FBAR $10,000, due dates | FinCEN pages | 2 to 3 (FinCEN, IRS abroad page, FinCEN notices) | Borderline |
| Form 8938 abroad thresholds | 8938 instructions | 1 | No |

Findings:
- Groups marked No ship in the engine today. Removing them is an engine change that needs golden
  tests, so it is not done here. The owner chooses per group: find two more sources, or label the
  result line "unconfirmed" in the UI, or hold the feature. See decision Q4 below.
- `docs/tax-rules-2026.md` still lists UNVERIFIED items that the app must not present as rules:
  overtime under the FEIE, Israeli rates and credit mechanics, Article 17 day-count conditions,
  state forms and the no-income-tax state list, FICA refunds, Form 1040-ES threshold, qualified
  alien status of a green card holder, and Form 8833 trigger.
- Form 1116 is the 2025 edition until the final 2026 PDF exists (G3, out of scope here).

### 2a. Update from ZT-P7 (2026-12-08): more sources found
Owner decision 2026-12-08: "Find more sources". Result, with links and read dates in
`docs/tax-rules-2026.md` section 10 and status in `site/data/tax-2026.json` `sourceStatus`:
- Now 3 or more independent sources (SOURCED): standard deduction and its add-ons, brackets,
  housing base and default limit, Schedule B, Additional Medicare Tax, Form 8938.
- Still under 3, labelled ESTIMATED on the result screen and in the data: Israeli city housing
  limits (only Notice 2026-25 lists them) and the Tax Table (only Publication 1040 (2026) prints
  the 2026 table; all of its rows agree with the engine rule).
- Known-answer tests: `scripts/test_sources.js` (runs in CI), `scripts/golden/table-2026.json`.

## 3. Disclaimer screen
Route `#/disclaimer`, footer link "Read this first", file `site/js/screens/disclaimer.js`,
strings `disclaimer.*` in `site/data/i18n/en.json`. The wording is a DRAFT written without legal
review, shows a visible "waits for legal review" line, and makes no liability, refund or
trademark statement. G1 owns the final wording.

## 4. G1 checklist (legal; Omer Hanegbi or Omri Siri; owner records the sign-off)
- [ ] Disclaimer wording on `#/disclaimer` and the "not tax advice" lines in `result.js`
- [ ] Wording about maximum refund or lowest tax (engine shows the lowest US tax, no refund promise)
- [ ] Liability and warranty wording
- [ ] Name "ZimplyTax" and domain zimplytax.com (trademark check)
- [ ] Privacy page claims match the build (no server, no analytics, on-device OCR)
- [ ] Practice banner removal approved (only after G2 as well)

## 5. G2 checklist (tax professional serving Americans in Israel)
- [ ] Reviewer named and engaged
- [ ] Golden returns in `scripts/test_engine.js` and `scripts/golden/` checked by hand
- [ ] FEIE, FTC and mixed comparison logic (Forms 2555, 1116)
- [ ] Every group marked No in section 2 confirmed or corrected
- [ ] UNVERIFIED items in section 2 resolved or kept out of the app
- [ ] Filled-form field maps checked against the final 2026 PDFs (after G3)
- [ ] FBAR and Form 8938 guidance wording

## Owner answers (2026-12-04)
- G2 reviewer: name later; launch stays blocked.
- G1 route: owner answered "me". Recorded as the owner driving the route; no sign-off exists. The organization rule still sends legal wording to Omer Hanegbi or Omri Siri.
- G3: keep the scheduled task.
- Groups under three sources: keep and flag for G2.

## 6. Owner steps to remove the banner (after G1 and G2 are signed)
1. Record both sign-offs with date and name in `docs/PLAN.md` (Gates section).
2. Open a branch, remove the `practice` div in `site/index.html`, the practice notes and stamp in
   `forms.js` and `result.js`, run `scripts/build-manifest.py`, guards and verify scripts, PR.

## 7. Owner decision of 2026-12-08: clean form pages (owner decision, not reviewed by a lawyer)
Owner's words: "remove the mark and let users download and print forms. have a disclaimer on the site and each page until the professional reviews the site ... you can leave a disclaimer dont make the pages unprintable with marks".
- The grey practice stamp is no longer drawn on any page of the filled form file (`site/js/forms/fill.js`).
- The practice banner ("Practice version, not for filing yet") stays on every screen of the app until a professional has reviewed the site. It lives in `site/index.html`, outside the router, so every route shows it.
- On the forms screen the line "Practice copy. Every page says so. Do not mail it yet." became "Practice version. The pages carry no mark, so check every line yourself before you sign and mail." The wording of `#/disclaimer` is unchanged.
- Tests: `scripts/forms_harness.js` (run by `verify_forms.py` in CI) fails if any page of any generated form file holds the stamp text, with a positive control; `scripts/verify_shell.py` checks the banner is visible on every screen at 375 and 1440 px, light and dark.
- This records the decision only. It gives no view on whether it is sufficient; legal questions go to Omer Hanegbi or Omri Siri.
