# Handoff: 2026-12-30 (ZT-DIV-1 upgrade proof passed, ready for PR)

Merge state: read it from git and GitHub, not from this file.

## Shipped
- ZT-1116: from age 65 the credit form leaves the senior deduction out of lines 3a and 18 | PR 147, live as `84a1d60db1`.

## Built, not merged
- ZT-DIV-1 | branch `feat/zt-div-1-ship` (contains `feat/zt-div-1`, head `14f5e7c`) | app files equal `14f5e7c`,
  manifest `090d602935`. "Yes" to other income asks which kinds; one page lists the papers and forms to bring.
  It calculates no dividend. No tax figure and no engine file changed.
- ZT-YEARS plan and 2025 figures | branch `docs/zt-years` (stacked on this one), pushed, no PR.

## Verified on this Mac, 2026-12-30
- Upgrade proof `verify_update.py site` (full run, live release to this code, both hosts): 299 of 299.
- Browser proofs on `14f5e7c`: bring 94 of 94, honest, spouse, keep, interview, i18n 664 of 664, a11y_tree 186,
  return, one: pass.
- `check.py`, contrast, privacy, sources, uptime tests, all `scripts/test_*.js` under `node`, form maps
  (235 fields, 0 missing): pass. gitleaks, full history of 249 commits: no leaks.
- Pictures of the new page (375 and 1440, Hebrew dark): no fault seen.
- Logs: `~/Claude Code/reports/zt-div-1-proofs-2026-12-30/`.

## Next steps, in this order
1. `cdp_sleep` passed. Run the other 16 proofs (shell, w2, store, idle, privacy, forms, polish, calm, fit, start, joy, fuzz,
   errors, estimated, trace, period). Results: in that reports folder. Rerun only what has no passing log.
2. PR (text: `pr-body.md` in that folder), merge on green with `--match-head-commit` and without `--delete-branch`.
3. Check live at 375 and 1440 px. Report to the CEO chat: no-loss proof, dividends still not calculated.
4. Then ZT-YEARS from `docs/zt-years-plan.md` (branch `docs/zt-years`), if the CEO chat says go.

## Unbuilt ideas
- chat: local_900ff5be-9426-4883-9f9b-608fbd113b3a
- ZT-YEARS slices Y2a to Y7 (2025 and 2026 filing, safe storage of past returns).
- ZT-1116-PDF, ZT-DIV-2, ZT-DIV-3 (`docs/zt-dividends-plan.md` section 3); each waits for the CEO chat's go.

## Not done / known issues
- 2025 IRS PDFs: download approved (owner form answer, 2026-12-30, relayed by the CEO chat: "Yes, download (Recommended)"), final
  forms from irs.gov into the project: 1040, Schedules 1, 1-A, 2, 3, B, 8812, Forms 2555, 1116, 6251, 8959, 8960.
  For ZT-YEARS (Y2a layouts, Y5 maps). Nothing downloaded yet.
- The IRS postponement for Israel ended September 30, 2026 (ESTIMATED, two IRS pages): a 2025 return made now may be late.
- Form 1116 line 12 when only one spouse excludes, and National Insurance paid to a US citizen in Israel: open
  for a tax professional.
- The app still ships the 2025 Form 1116 PDF.
- Start page: critic 67, live page 63, target 85. The CEO chat wants no more rounds.
- UNKNOWN: a real phone, Safari, Firefox, a screen reader, a native Hebrew reader.
- Delete no branch, worktree or draft without the owner's yes. Branch `docs/design-audit-2026-12-16` has a local
  commit `a74ccae` that must not be pushed before someone checks its pictures: they may show a username.

## Playbook changes
- Section 7: run the Node tests with `node` (`jsc` hides failures), where `pypdf` lives, and a `pgrep` pattern that
  does not match other chats' wait loops.

## Open decisions (need the owner)
1. The phone test, one small step at a time.
2. The old address (`docs/old-address.md`) and a native Hebrew reader.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: ~/Claude Code/ZimplyTax, from branch `feat/zt-div-1-ship`.
> Read CLAUDE.md and docs/HANDOFF.md. Finish ZT-DIV-1: "Next steps" above, 1 to 3.
> Done when: merged, seen live at 375 and 1440 px, reported to the CEO chat (line 1 of ~/HQ/CEO-NOW.md).
> Out of scope: every other slice until the CEO chat says go. Start no other sessions.
