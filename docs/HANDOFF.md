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
- Help with other income | decided ("Step 1 plus dividends", 2026-12-28, relayed), plan only | `docs/zt-dividends-plan.md`.

## Verified on this Mac
- `verify_trace.py`: 106 of 106. The parts add up in all 4,071 ways, with the two new cases included.
- All guards, and the engine, case and form tests.

## Not done / known issues
- **Live fault, found 2026-12-28:** aged 65 or older, the credit form keeps the senior deduction in lines 3a and 18. Wrong credit in
  86 of 1,344 invented returns (641 dollars at most, almost always too low). Next slice: ZT-1116.
- Form 1116 line 12 when only one spouse excludes: open for a tax professional.
- The second calculation used the 2025 instructions for Forms 1116 and 6251.
- Printing is not checked in a real print dialog; the downloaded IRS PDF files carry no warning (`docs/IDEAS.md`).
- UNKNOWN: a real phone, Safari, Firefox, a screen reader, a native Hebrew reader.

## Open decisions (need the owner)
1. Which dividends the first version works out (open points in `docs/zt-dividends-plan.md`).
2. The phone test, about 10 minutes, one small step at a time.
3. The old address (`docs/old-address.md`) and a native Hebrew reader.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: ~/Claude Code/ZimplyTax. Start the branch from origin/main.
> Read CLAUDE.md, docs/HANDOFF.md and "Owner decisions of 2026-12-25" in docs/PLAN.md. **Start no slice before the CEO chat says go (its message, 2026-12-28).** Then: ZT-1116 of docs/zt-dividends-plan.md (section 3), ZT-1116-PDF, ZT-DIV-1, then the owner's phone test.
