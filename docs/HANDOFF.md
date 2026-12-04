# Handoff: 2026-12-04

## Shipped
- T10 launch gate preparation | `docs/launch-gate.md` (test results, sourcing audit of 46 figures, G1 and G2 checklists, owner steps to remove the banner), draft disclaimer screen `#/disclaimer` (`site/js/screens/disclaimer.js`, `disclaimer.*` strings, footer link "Read this first"). No engine change. Practice banner STAYS.
- Merged meanwhile: T7 form fixes after an independent review (PR 16), Form 8938 threshold check and worksheet (PR 17). Earlier: T1 to T9.

## Verified
- `jsc -m` test_engine, test_feie, test_optimize, test_interview, test_w2, test_store: ALL PASS (jsc path: /System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc).
- `check.py` all ok. Headless Chrome: verify_polish (366), verify_interview, verify_w2, verify_store, verify_forms (32 returns): ALL PASS. polish, store and forms take the repo root as argument 1; interview and w2 take `site`.
- Not shown on a rendered screen: the `#/disclaimer` page itself (local http.server would not start in this session); polish run shows no console errors.

## Not done / known issues
- Still open from the review: Form 8938 has a threshold check and worksheet only (PR for feat/8938-check), no filled PDF (Part V and VI need account numbers the app does not collect; the f8938.pdf is not in the repo); the 8812 Yes/No boxes are not ticked (Schedule B line 8 and 7b and 1040 line 12b are done, see the gaps PR; note a new interview question `foreignTrust`, so older saved answers ask one more question); Form 1116 general-category box and Part II column (t); Form 1116 kept with a zero credit in one case; Form 2555 line 25 blank rule; `unmappedLines` ignores zero lines.
- UNVERIFIED (IRS instructions not read): Form 1116 line 3a contents (QBI and Schedule 1-A), whether Form 1116 Schedule B (carryover) is required, minus sign versus parentheses on 1040 line 8 and Schedule 1 lines 9 and 10.
- Form 1116 is the 2025 edition: rebuild its map when the 2026 form is published (scheduled task pulls it in January and February).
- Not covered: a real second browser tab for the cross-tab delete; `test_w2.js` and `test_interview.js` are not in CI.

- Sourcing audit did not re-fetch pages. Groups under three sources ship and are flagged for G2: standard deduction, brackets, Tax Table (inference), housing limits, Schedule B, Additional Medicare, Form 8938, FBAR borderline.
- UNVERIFIED items in `docs/tax-rules-2026.md` stay out of the app (overtime under FEIE, Israeli rates, Article 17, state lists, FICA refund, 1040-ES, qualified alien, Form 8833).
- Form 1116 is the 2025 edition (G3). No VoiceOver check. test_w2, test_interview and verify scripts are not in CI.

## Open decisions (need the owner)
1. G2 reviewer: name not yet given | recommended: name one before any launch
2. G1 sign-off: owner answered "me"; the organization rule sends legal wording to Omer Hanegbi or Omri Siri | recommended: send them `docs/launch-gate.md` section 4
3. Banner removal waits for both signatures in `docs/PLAN.md`
4. Form 8938 filled PDF | recommended: no, keep the worksheet; the owner decides after G2

## Next session prompt
> Model: Sonnet. Effort: low.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md and docs/HANDOFF.md. Only if G1 and G2 are recorded in docs/PLAN.md: remove the practice banner per docs/launch-gate.md section 6. Otherwise stop.
