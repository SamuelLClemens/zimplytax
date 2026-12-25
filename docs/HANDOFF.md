# Handoff: 2026-12-23 (ZT-OTHER-INCOME)

## Shipped
- ZT-OTHER-INCOME | PR 133 | merge commit `ab49335` | live version `a804df54c3`. Every filer is asked about their own other income. "yes" warns on the result and the printed result page. No figure changes. English print is complete; in Hebrew print the warning is present but cut off (below).

## Verified
- New tests fail on the old code (5 engine, 5 interview) and pass now.
- 21 money cases: figures identical between old and new code.
- CI green on PR 133 (guards, scan, proofs, Cloudflare Pages).
- Live site, headless Chrome, 375 and 1440 px, English and Hebrew: 170 PASS lines, 0 FAIL.
- A separate checker found no regression.

## Not done / known issues
- The forms screen and the downloaded PDF carry neither this warning nor the spouse one.
- The Hebrew result page printed from headless Chrome is cut off at the left edge. Older than this change (`docs/IDEAS.md`). Not checked in a real print dialog.
- One Hebrew reload in the first proof run read back no answers. Five later rounds kept all; the cause is not proven.
- UNKNOWN: a real phone, Safari, Firefox, a screen reader, a native Hebrew reader.

## Playbook changes
- Section 7: old saves open on the check screen; proofs wait for the end state (2026-12-23).

## Open decisions (need the owner)
- Should "yes" (own or spouse) block printing, and appear on the forms screen and PDF?
- Older owner items: OWNER DESK, section "ZimplyTax, 2026-12-17", plus DNS record (`docs/old-address.md`), Hebrew reader, E2 header, HSTS.

## Update 2026-12-25 (docs only)
- Owner decisions of 2026-12-25 and three follow-ups from the PR 136 recheck are in `docs/PLAN.md` ("Owner decisions of 2026-12-25") and in playbook section 9. English and Hebrew only.
- ZimplyTax waits for a free place: Zimpost and be4now work first. Ask the CEO session before new work.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: ~/Claude Code/ZimplyTax. Start the branch from origin/main.
> Read CLAUDE.md, docs/HANDOFF.md and "Owner decisions of 2026-12-25" in docs/PLAN.md. Next in order: a tax correctness test of the family's kind of case (W-2 salary from a US employer, living in Israel), then the owner's phone test, then ZT-TRACE, then the start page.
