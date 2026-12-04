# Handoff: 2026-12-04 (full audit and its fixes)

## Shipped
- Full audit report: `docs/audit-2026-12-04-full.md` (PR 40). Delta on top of `docs/audit-v1.md`: code, security, design on real screens, live site, engineering health. Findings A to R, each with a measured value.
- Finding A, Form 8959 filed only when required | PR 33 | 299fa96
- Finding C, updates never discard interview answers | PR 34 | 4dbab91
- Finding B, Form 2555 line 34 includes the salary, with a golden test | PR 37 | 00b787b
- Findings D and E in part, CI runs the interview and W-2 tests, `site/_headers` forbids framing | PR 38 | db46847
- Finding I, the forms screen "left blank" list names only forms in the file | PR 41 | b1cf439
- By other sessions today: W-2 box 5 (PR 35), late filing research (PR 36), F6 travel days (PR 32), states research (PR 39). Earlier: T1 to T13, T15.

## Scores (a judgment against the evidence, not a statement that the app is fit for filing: G1 and G2 are open)
| Area | Before | After |
|---|---|---|
| Code | 7.5 | 8.0 |
| Security | 7.5 | 8.5 |
| Design | 7.5 | 7.5 |
| Functionality | 6.5 | 8.5 |
| Tax accuracy | 6.0 | 7.5 |
| Overall | 7.0 | 8.0 |

## Verified (2026-12-04)
- Local, on the PR 41 branch: `check.py` 7 of 7 guards ok. `jsc -m` all 8 `scripts/test_*.js` ALL PASS. `verify_interview.py site OUT`: 68 of 68 (was 66), 52 requests all same-origin.
- Live after PR 41 (headless Chrome over CDP): manifest `0860fe06bf` equals `main`, 169 s after the merge. Forms screen at 375 and 1440 px with an invented person (29 answers in memory): the file holds Form 1040, Schedule 1 and Form 2555; the "left blank" list has 4 items and names only Form 2555; 0 forms named that are not in the file; banner shown; no sideways scroll.
- Live update flow across a real deploy (375 px, one answer in memory, page opened on `e740e151e5`): update bar shown, page not reloaded, 1 answer kept, "Update now" then loads `0860fe06bf`.
- Design: 56 screenshots (375 and 1440, light and dark), 0 with sideways scroll, banner on 56 of 56. Filled PDF: 11 pages rendered, practice stamp on 11 of 11.
- PRs 33, 34, 37 and 38 were each checked live after their deploy (see the report, section 4).

## Not done / known issues
- Audit backlog, no sign-off needed, in `docs/PLAN.md` ("Audit 2026-12-04 backlog"): F next, then the rest of D, O, J, K, L, M, N, P, Q, G, E3, E5, R.
- R (new, low): the version line shows the newest manifest version while the old page still runs (measured live: footer `0860fe06bf` before "Update now").
- None of the 6 `scripts/verify_*.py` proofs runs in CI (they need Chrome); only `check.py` and the 8 test files do.
- F2 and F3 (Form 2555 Parts I to III, form maps) belong to the master session's slices, not started here.
- Finding H (Schedule 8812 line 21): UNVERIFIED until the 2026 instructions are read; not shipped.

## Open decisions (need the owner)
1. G1 sign-off: disclaimer and refund wording, liability, name and trademark, and whether the 8 pt grey practice stamp on the PDF is prominent enough | route: Omer Hanegbi or Omri Siri through the owner, not answered here
2. G2 reviewer: golden returns, F5, F7, F8 per-spouse questions, the rest of F4, U1 to U9 | recommended: name the reviewer before launch
3. E4: the passcode rule (length, or a strength check; the minimum is 8 characters today) | owner decides
4. E2: whether to remove `access-control-allow-origin: *` with a `_headers` rule | owner decides
5. F15: exchange-rate help for shekel amounts (needs a sourced rate) | recommended: wait for G2
6. Finding H: fix once the 2026 Schedule 8812 instructions are read, or leave it to G2
7. Form 8938 filled PDF | recommended: keep the worksheet until G2

## Next session prompt
> Model: Sonnet. Effort: low.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/HANDOFF.md and the "Audit 2026-12-04 backlog" section of docs/PLAN.md. Check with the owner whether T14 (F2: fill Form 2555 Parts II and III from the answers, map built from the real PDF, golden tests) is still free; if so build T14, otherwise take backlog finding F from docs/audit-2026-12-04-full.md.
> Done when: the PR is merged on green and the change is checked on the live site at 375 and 1440 px. Out of scope: anything waiting on G1 or G2, CSP changes, any rule without an IRS or treaty source.
