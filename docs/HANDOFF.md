# Handoff: 2026-12-04

## Shipped
- T7 form fixes after an independent Opus review | PR (this branch `fix/t7-form-defects`): Schedule 8812 line 16b dollar amount now goes to the result box (`f2_4`) and the child count to `f2_3` (engine key `16bCount`); Schedule 1 line 8d prints without a minus sign (the form prints the parentheses); Form 1116 line 1a fills column A and the total; Schedule B Part III is left blank when the foreign account question was not answered, and the FBAR box is ticked only when 7a is Yes; Form 1040 lines 27a, 13a and 23 stay blank when the engine flags them "not computed".
- Stronger tests: `scripts/test_forms.js` (CI, node): no field shared by two lines, 16b split, 8d positive, 1116 1a, blank rules, Part III, every non-zero line mapped. `scripts/forms_harness.js`: an empty field is no longer read as 0, check boxes (filing status, 7a, FBAR) are read back, blank lines must be empty. `scripts/check_form_maps.py` exits 1 when a mapped field is missing from the PDF.
- Earlier: T1 to T9 merged (PRs 1 to 15).

## Verified
- `check.py` all ok; `jsc -m` test_engine, test_feie, test_optimize, test_interview, test_forms: ALL PASS.
- `python3 -I scripts/verify_forms.py . OUT` in headless Chrome: 32 filled returns, 2317 field comparisons, same-origin, ALL PASS.

## Not done / known issues
- Still open from the review: Form 8938 has a threshold check and worksheet only (PR for feat/8938-check), no filled PDF (Part V and VI need account numbers the app does not collect; the f8938.pdf is not in the repo); the 8812 Yes/No boxes are not ticked (Schedule B line 8 and 7b and 1040 line 12b are done, see the gaps PR; note a new interview question `foreignTrust`, so older saved answers ask one more question); Form 1116 general-category box and Part II column (t); Form 1116 kept with a zero credit in one case; Form 2555 line 25 blank rule; `unmappedLines` ignores zero lines.
- UNVERIFIED (IRS instructions not read): Form 1116 line 3a contents (QBI and Schedule 1-A), whether Form 1116 Schedule B (carryover) is required, minus sign versus parentheses on 1040 line 8 and Schedule 1 lines 9 and 10.
- Form 1116 is the 2025 edition: rebuild its map when the 2026 form is published (scheduled task pulls it in January and February).
- Not covered: a real second browser tab for the cross-tab delete; `test_w2.js` and `test_interview.js` are not in CI.

## Open decisions (need the owner)
1. G2 who reviews the golden returns (before the launch gate) | recommended: name them now
2. G1 sign-off route: organization rule sends legal questions to Omer Hanegbi or Omri Siri | recommended: keep until the owner says otherwise in the chat
3. Form 8938 filled PDF | recommended: no, keep the worksheet; the owner decides after G2

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/SUBSESSIONS.md and docs/HANDOFF.md. Close the remaining form gaps listed under Not done (start with Schedule B Part III line 8 and 7b, 1040 line 12b, the 8812 Yes/No boxes), then add Form 8938 if the owner agrees. Each with a test that can fail.
> Out of scope: launch gate (T10), 2026 Form 1116 map (wait for the form).
