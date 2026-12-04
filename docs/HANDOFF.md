# Handoff: 2026-12-04 (T13 audit fixes)

## Shipped
- T13 (`feat/13-audit-fixes`): F16 pdf-lib kept at install so the forms work offline; F10 verify_polish seed and screens; F14 answer-relation validation with tests. Shipped meanwhile by other PRs: F1, F4 inputs and F13 (PR 27), F8 warning (PR 29), Schedule 1-A senior deduction, Form 8959 and Schedule 2 (PR 30, which settled F12). Manifest rebuilt after the rebase on PR 30. `check.py` no longer scans `.claude/` worktrees for dashes.
- T12 Phase 0 audit of v1: `docs/audit-v1.md` (what was checked with measured results, 16 findings F1 to F16 each with a proposed fix, UNVERIFIED list U1 to U9, missing forms, G1/G2 questions, proposed slices T13 to T16). No engine, form or site change. Practice banner STAYS.
- Earlier: T11 form gaps (PR 22), T10 launch gate, T7 form fixes, Form 8938 worksheet, T1 to T9.

## Verified (2026-12-04, branch `feat/13-audit-fixes` after the rebase on PR 30)
- `check.py` all ok. `jsc -m` all 8 `scripts/test_*.js` ALL PASS. `verify_interview.py site OUT`: ALL PASS including the offline PDF, 52 requests all same-origin. `verify_shell.py site OUT`: 57 of 57. `verify_polish.py . OUT`: 406 of 406, 54 requests all same-origin.

## Verified (2026-12-04, branch `feat/12-audit-v1`)
- `check.py` all ok. `jsc -m` all 8 `scripts/test_*.js` ALL PASS. `check_form_maps.py` (pypdf, no `-I`): 151 fields, 0 missing. `verify_forms.py`: 34 returns, 2480 comparisons PASS. `verify_shell.py site OUT`: 57 of 57. `verify_store.py`, `verify_interview.py site OUT`, `verify_w2.py site OUT`: ALL PASS. All network logs same-origin (46 to 63 requests per run).
- `verify_polish.py` as committed: 346 of 366 (stale seed lacks `foreignTrust`, finding F10). Scratch copy with the seed fixed and `#/forms`, `#/disclaimer` added: 406 of 406.
- Sources read verbatim: Rev. Proc. 2025-32, Notice 2026-25, 2026 Forms 2555, Schedule 8812 and B, 2025 Form 8959, FinCEN due-date PDFs, i2555, i8938. Not read: 2026 Tax Table, Schedule 1-A.

## Top findings (see the audit for the rest)
- F1: bona fide residence offered to green card holders; the instructions allow it only for a citizen or national of a treaty country. F4: Schedule 1-A, Form 8959 and EIC ship as not computed. F2: Form 2555 Parts I to III left blank. F16: forms cannot be made offline until made once online (pdf-lib not precached). F10: `verify_polish.py` seed stale. F1 fix is a treaty-country citizen or national question, not Israel only.

## Open decisions (need the owner)
1. G2 reviewer: name not yet given | recommended: name one before launch
2. G1 sign-off: route is Omer Hanegbi or Omri Siri (`docs/launch-gate.md` section 4)
3. Which next slice: Form 2555 Parts II and III (F2), then the rest of Schedule 1-A (tips, overtime) once sourced (U5)
4. Form 8938 filled PDF | recommended: keep the worksheet until G2

## Next session prompt
> Model: Sonnet. Effort: low.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/HANDOFF.md and docs/audit-v1.md section 6 and 9. Read audit-v1.md section 10. Build T14 (F2: fill Form 2555 Parts II and III from the answers) on a branch with golden tests; build the map from the real PDF.
