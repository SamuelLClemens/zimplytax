# Handoff: 2026-12-30 (ZT-DIV-1 built, browser proofs still to run)

Merge state: read it from git and GitHub, not from this file.

## Shipped
- ZT-1116: from age 65 the credit form leaves the senior deduction out of lines 3a and 18 | PR 147, live as `84a1d60db1`.

## Built, not merged
- ZT-DIV-1 | branch `feat/zt-div-1` | code and proofs at `c696bfc`, manifest `090d602935`. "Yes" to other income asks which kinds; one page
  lists the papers and forms to bring. It calculates no dividend. The nine faults of the separate check are fixed
  (`docs/zt-dividends-plan.md`). No tax figure and no engine file changed.

## Verified on this Mac
- `check.py`, `check_form_maps.py` and the engine, interview and form tests that run under `jsc`: pass.
- One review by a fresh Opus helper, on `88a91e4`: no saved answer lost, no security finding. Its faults are fixed in `ee2bd78`
  and `267c321`, except that a new save opened on the older release has no committed proof (accepted).
- `verify_update.py` from the live release: 56 of 56 on `88a91e4`. The proof is stricter since then and has NOT run on this code.
- `verify_bring.py`: the last run gave 79 ok and 15 failures, all from one wrong check, since corrected. NOT run again yet.
- Pictures of that run (phone, desktop, dark, Hebrew, print): no fault seen, looked at as small copies.

## Next steps, in this order
1. Take the Chrome lock (`/private/tmp/claude-chrome.lock`, Zimpost has first call), then run `verify_bring.py site OUT`.
2. Upgrade proof: `ZT_ONLY=1:3 python3 -I scripts/verify_update.py site OUT` (zimplytax.com, entry "before ZT-DIV-1").
3. The other browser proofs, then the secret scan (playbook, section 4).
4. PR, merge on green with `--match-head-commit` and without `--delete-branch`. Check live at 375 and 1440 px.
5. One report to the CEO chat, with the no-loss proof, and that dividends are still not calculated.

## Unbuilt ideas
- chat: local_c73cc109-197a-45fc-bddb-ecf3b9f08ac6
- No new ones. ZT-1116-PDF, ZT-DIV-2 and ZT-DIV-3 are in `docs/zt-dividends-plan.md`, section 3; each waits for the CEO chat's go.

## Not done / known issues
- Form 1116 line 12 when only one spouse excludes, and National Insurance paid to a US citizen in Israel: open for a tax professional.
- The app still ships the 2025 Form 1116 PDF.
- Start page: critic 67, live page 63, target 85 not reached. The CEO chat wants no more rounds; the target is on the owner desk.
- UNKNOWN: a real phone, Safari, Firefox, a screen reader, a native Hebrew reader.
- Delete no branch, worktree or draft without the owner's yes. Branch `docs/design-audit-2026-12-16` has a local commit `a74ccae`
  that must not be pushed before someone looks at its pictures: they may show a username.

## Playbook changes
- Section 7: two lessons of 2026-12-30 (an old open tab, and lists that hold back a result).

## Open decisions (need the owner)
1. The phone test, one small step at a time.
2. The old address (`docs/old-address.md`) and a native Hebrew reader.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: ~/Claude Code/ZimplyTax, from branch `feat/zt-div-1`.
> Read CLAUDE.md and docs/HANDOFF.md. Finish ZT-DIV-1: "Next steps" above, 1 to 5.
> Done when: merged, seen live at 375 and 1440 px, reported to the CEO chat (line 1 of ~/HQ/CEO-NOW.md).
> Out of scope: every other slice, until the CEO chat says go. Start no other sessions.
