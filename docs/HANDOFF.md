# Handoff: 2026-12-28 (ZT-TRACE, family cases, start page)

Merge state: read it from git and GitHub, not from this file.

## Work of this session
- ZT-TRACE | PR 140 | "How I got this number" on the result screen. No tax figure changes.
- Two family cases (US pay, living in Israel) | PR 141 | tests only. The app agrees with a second, separate calculation.
- A couple's pay with cents gave -$1 of income; fixed with a test (ZT-CENTS) | merged in PR 142 (PR 143 closed).
- Start page, second round | PR 142 | `docs/zt-start2-spec.md`.
- Clearer words in "How I got this number", and a privacy link on the start page | PR 144.
- Start page says what to bring | branch `feat/zt-ready`, stacked on PR 144, no PR yet. Open one after 144 merges. Critic: 67, live page 63, target 85.
- CI: a cancelled run now really stops (`!cancelled()` in place of `always()` on the proof steps).
- Help with other income | specification only | `docs/zt-other-income2-spec.md`.

## Verified on this Mac
- `verify_trace.py`: 106 of 106. The parts add up in all 4,071 ways, with the two new cases included.
- All guards, and the engine, case and form tests.

## Not done / known issues
- Form 1116 line 12 when only one spouse excludes: open for a tax professional.
- The second calculation used the 2025 instructions for Forms 1116 and 6251.
- Printing is not checked in a real print dialog; the downloaded IRS PDF files carry no warning (`docs/IDEAS.md`).
- UNKNOWN: a real phone, Safari, Firefox, a screen reader, a native Hebrew reader.

## Open decisions (need the owner)
1. How far to help with other income (three choices in the specification).
2. The phone test, about 10 minutes, one small step at a time.
3. The old address (`docs/old-address.md`) and a native Hebrew reader.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: ~/Claude Code/ZimplyTax. Start the branch from origin/main.
> Read CLAUDE.md, docs/HANDOFF.md and "Owner decisions of 2026-12-25" in docs/PLAN.md. Next: the owner's phone test, then the owner's choice on other income.
