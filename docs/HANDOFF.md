# Handoff: 2026-12-28 (ZT-TRACE, family cases, start page)

Merge state: read it from git and GitHub, not from this file.

## Work of this session
- ZT-TRACE | PR 140 | "How I got this number" on the result screen. No tax figure changes.
- Two family cases (US pay, living in Israel) | PR 141 | tests only. The app agrees with a second, separate calculation.
- A couple's pay with cents gave -$1 of income; fixed with a test (ZT-CENTS) | merged in PR 142 (PR 143 closed).
- Start page, second round | PR 142 | `docs/zt-start2-spec.md`.
- Clearer words in "How I got this number", and a privacy link on the start page | PR 144.
- Start page says what to bring | branch `feat/zt-ready`, merged in PR 145. Critic: 67, live page 63, target 85.
- CI: a cancelled run now really stops (`!cancelled()` in place of `always()` on the proof steps).
- ZT-1116: from age 65 the credit form leaves the senior deduction out of lines 3a and 18 | branch `feat/zt-1116-senior`.
- Help with other income | decided ("Step 1 plus dividends", 2026-12-28, relayed) | `docs/zt-dividends-plan.md`.
- ZT-DIV-1: "yes" asks which kinds; one page lists the papers and forms to bring | branch `feat/zt-div-1`. It works out no dividend.

## Verified on this Mac
- `verify_trace.py`: 106 of 106. The parts add up in all 4,071 ways, with the two new cases included.
- All guards, and the engine, case and form tests.
- ZT-1116: four returns at 65, 292 figures, equal to a separate calculation from the IRS papers. No return under 65 changes.

## ZT-DIV-1: resumed by the CEO chat, 2026-12-29. Steps, in this order
1. Done 2026-12-29: the nine faults of the separate check are fixed (`docs/zt-dividends-plan.md`, ZT-DIV-1).
2. Run `scripts/verify_bring.py site OUT` (never run yet) and look at its pictures and print files.
3. Prove the upgrade from the live version (manifest `84a1d60db1`): a save made there, with other income "yes", opens after
   the update with every answer and setting, and is asked the list once. `verify_update.py` now holds this case (entry "before ZT-DIV-1").
4. Run the other browser proofs and the secret scan. Then one push, a PR, merge on green, check live, report to the CEO chat.

## Not done / known issues
- Form 1116 line 12 when only one spouse excludes: open for a tax professional.
- The second calculation used the 2025 instructions for Forms 1116 and 6251.
- Printing is not checked in a real print dialog; the downloaded IRS PDF files carry no warning (`docs/IDEAS.md`).
- Dividends are still not worked out: the stop stays until ZT-DIV-2 and ZT-DIV-3 ship.
- UNKNOWN: a real phone, Safari, Firefox, a screen reader, a native Hebrew reader.

## Open decisions (need the owner)
1. The phone test, one small step at a time.
2. The old address (`docs/old-address.md`) and a native Hebrew reader.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: ~/Claude Code/ZimplyTax. Start the branch from origin/main.
> Read CLAUDE.md, docs/HANDOFF.md and "Owner decisions of 2026-12-25" in docs/PLAN.md. **Start no slice before the CEO chat says go (its message, 2026-12-28).** First finish ZT-DIV-1 on `feat/zt-div-1` (steps above). Then, from docs/zt-dividends-plan.md (section 3): ZT-1116-PDF, ZT-DIV-2, ZT-DIV-3, then the owner's phone test.
