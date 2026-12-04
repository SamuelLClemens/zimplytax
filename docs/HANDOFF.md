# Handoff: 2026-12-04 (T11)

## Shipped
- T11 form gaps (branch `feat/11-form-gaps`): Schedule 8812 Yes/No boxes (line 12, 19, 16b) ticked from the numbers, line 19 blank on a No; Form 1116 general category box (d) and Israeli tax also in Part II column (t); Form 1116 left out when credit and line 14 are both 0 (kept for a carryover); Form 2555 line 25 blank; `unmappedLines` now reports zero lines unless the map lists them in `blankWhenZero`. `selectForms(option, input, figures)` has a third argument (the 16b box needs the threshold). Decisions and UNVERIFIED items: `docs/tax-rules-2026.md` section 8a. No engine change. Practice banner STAYS.
- Earlier: T10 launch gate preparation (`docs/launch-gate.md`, `#/disclaimer`), T7 form fixes (PR 16), Form 8938 worksheet (PR 17), T1 to T9.

## Verified
- `jsc -m` every `scripts/test_*.js`: ALL PASS (jsc: /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc). `check.py` all ok. `check_form_maps.py` (needs pypdf, run without -I): 0 missing, boxes checked against the printed Yes/No and category letter. `verify_forms.py . OUT` (34 returns, 2480 comparisons incl. boxes and column t): ALL PASS, all requests same-origin.
- Not re-run: verify_polish (forms screen change is one argument only). Not shown on a rendered screen: the filled PDFs were read back, not looked at.

## Not done / known issues
- Form 8938 has a threshold check and worksheet only, no filled PDF (needs account numbers the app does not collect).
- UNVERIFIED, left blank: Form 1116 (j) Paid / (k) Accrued, line h and i, Part II country and date; Form 1116 line 3a contents (QBI, Schedule 1-A); whether Form 1116 Schedule B (carryover) is required; minus sign versus parentheses on 1040 line 8 and Schedule 1 lines 9 and 10.
- Form 1116 is the 2025 edition: rebuild its map when the 2026 form is published (scheduled task checks in January and February).
- Not covered: a real second browser tab for the cross-tab delete; `test_w2.js`, `test_interview.js` and the verify scripts are not in CI.
- Sourcing audit did not re-fetch pages. Groups under three sources ship and are flagged for G2: standard deduction, brackets, Tax Table (inference), housing limits, Schedule B, Additional Medicare, Form 8938, FBAR borderline. UNVERIFIED items in `docs/tax-rules-2026.md` stay out of the app.

## Open decisions (need the owner)
1. G2 reviewer: name not yet given | recommended: name one before any launch
2. G1 sign-off: owner answered "me"; the organization rule sends legal wording to Omer Hanegbi or Omri Siri | recommended: send them `docs/launch-gate.md` section 4
3. Banner removal waits for both signatures in `docs/PLAN.md`
4. Form 8938 filled PDF | recommended: no, keep the worksheet; the owner decides after G2

## Next session prompt
> Model: Sonnet. Effort: low.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md and docs/HANDOFF.md. Only if G1 and G2 are recorded in docs/PLAN.md: remove the practice banner per docs/launch-gate.md section 6. Otherwise stop.
