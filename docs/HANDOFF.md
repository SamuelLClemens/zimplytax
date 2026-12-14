# Handoff: 2026-12-14 (master session, week of 2026-12-14)

## Shipped (all merged to main, squash)
- ZT-UPD1 older installed copies update without loss | PR 81 | b9c794d (rebased; the `proofs` failure was the `cdp.py` wait race fixed by PR 82)
- ZT-M1 score, master plan, flow measure | PR 83 | fc8b6ce (`docs/SCORE-2026-12-14.md`, `docs/proof-flow.md`)
- ZT-M2 and ZT-M5 375 px heights with insets, live network capture | PR 84 | be2d7ae
- ZT-M6 numbers above 100 billion refused, hostile-values test in CI | PR 85 | b1f94aa
- ZT-M3 accessibility tree proof (240 checks, in CI) | PR 86 | 20bb92c
- ZT-M9 calendar shows the month just added, one dead function removed | PR 87 | 797e818

## Verified
- Local: `check.py`, jsc runs of the node tests, `verify_shell` 93/93, `verify_update` 206/206, `verify_interview` ALL PASS, `verify_a11y_tree` 240/240. CI `guards` and `proofs` green on every PR above (proofs about 9 min).
- Measured 375 px: 29 questions, 65 taps landing to download, calendar 1,340 px, review 2,040 px, 49 live requests all one host.

## Score (2026-12-14, `docs/SCORE-2026-12-14.md`)
C1 10, C2 9, C3 10, C4 8, C5 5, C6 9, C7 4, C8 4, C9 7, C10 2, C11 6, C12 UNKNOWN, C13 8, C14 8, C15 6, C16 7.

## Not done / known issues
- ZT-M8 (C11 6 to 8): fewer taps by prefilled zero answers; needs engine golden tests green. Tap metric only falls by removing questions or defaults.
- C12: no side-by-side with a leader (FreeTaxUSA) yet; needs screenshots of the leader.
- ZT-A17 lazy screen imports (C13 9, speed), ZT-M7 source pointers (needs owner), route and `?lang` fuzz in a browser (C14 9).
- C9 7: record several green CI runs in a row (now there are six); then 8.
- The local branch of this worktree sits on a feature branch; stale remote and local branches listed in the 2026-12-08 handoff are still undeleted (owner approves).

## Open decisions (owner desk, `reports/owner-desk-2026-12-08.md`)
1. DNS: bring back zimplytax.zimpost.com | recommended: yes (C5 5 to 8).
2. Hebrew: English only, or native review | recommended: native review later, English now.
3. G1 (Omer Hanegbi or Omri Siri) and G2 sign-offs | blocks C7, C10.
4. Optional: a VoiceOver listening run (C2 9 to 10).

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/HANDOFF.md, docs/SCORE-2026-12-14.md. Next slice: C12 (leader side-by-side, ten points, with screenshot paths) then ZT-M8.
> Done when: C12 has ten yes or no lines with files; ZT-M8 run is at most 40 taps with golden tests and `verify_interview.py` green. Out of scope: G1, G2, CSP, DNS.
