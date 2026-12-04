# Handoff: 2026-12-04

## Shipped
- T5 Interview | PR 8 (merge 6e189e6): `site/data/interview.json` (29 questions, showIf, explain, example), `js/lib/interview.js` (pure logic), screens interview, review, result, day calendar, bank account list, last-state check. Details in `docs/engine.md`.
- Earlier: G5 live, T3 Form 2555, T4 Form 1116 and optimizer (PRs 3 to 7).

## Verified
- `check.py` all ok; `jsc -m` test_engine, test_feie, test_optimize, test_interview (18 cases): ALL PASS.
- `python3 -I scripts/verify_interview.py site OUT` (headless Chrome, 375 and 1440): a fictional person answers all questions and sees the result (exclusion only, $5,000 back; credit only $12,570 to pay, as golden o1). No horizontal scroll, taps 44 px or more, no console errors, same-origin only.

## Not done / known issues
- Answers are in memory only (T8 saves). A reload loses them.
- Days abroad = 365 minus US days; any part of a day in the US counts. Israeli tax is typed in US dollars by the user (no shekel converter).
- Only Florida is known as a state; other states show a note. Light and dark checked by screenshots only for dark.
- Form 1116 is the 2025 edition; FBAR, MAGI items still have one source; IRS Notice 2025-53 unread.
- Standing owner rule: the classifier blocks `gh pr merge`; the owner merged PR 8.

## Open decisions (need the owner)
1. G2 tax professional name (before T7) | recommended: pick before T6 ends
2. G3 final 2026 IRS PDFs (scheduled task pulls them Mondays in Jan and Feb) | recommended: keep

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md and docs/HANDOFF.md. Run /slice for slice T6: W-2 photo (Tesseract.js, lazy, confirm screen per box, manual fallback; fills wages, withholding, boxes 4 and 6 in the interview).
> Done when: a fictional sample W-2 image fills the boxes; no outside host in the network log.
