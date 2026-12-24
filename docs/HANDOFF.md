# Handoff: 2026-12-24 (ZT-SCOPE)

## ZT-CASES, stopped (2026-12-24)
- Shipped: nothing. Not pushed, no PR, no app file changed.
- Result: persons 1 to 4 and 6 to 8 match the independent figures on the compared lines, person 10 gives the expected warning, persons 5 and 9 differ (see `docs/PLAN.md`, "ZT-CASES gaps found").
- Proof: `jsc -m scripts/test_cases.js` gives 4 failed checks, all for persons 5 and 9.
- Not done: CI step, working and source links in the fixtures, real-app typing and PDF read-back, booklet, checker, guards.
- Next: decide on the two gaps, rebase on main, then finish the list above.
- Playbook changes: none.

## Shipped
- ZT-SCOPE | PR 134 | merge commit `e4e4fab` | live version `4153b5dec4`. One findings list (`site/js/lib/findings.js`) feeds the result page, the check page, the forms page and their printouts. A calm stop says what is not covered. One check page replaces the old lists. No raw "Failed to fetch". Hebrew pages print whole. Dark-mode devices print in light colours. No tax figure changed.

## Verified
- Engine and figure files unchanged; golden returns pass; old and new figure dumps identical.
- PR CI: 4 of 4 passed on `0298aa1` (guards, scan, proofs, Cloudflare Pages).
- Printouts, headless Chrome, English and Hebrew, 375 and 1440 px: result, check and forms read whole. Dark mode without background colours: English result, 375 px only.
- A separate checker found five faults; all fixed before the merge.
- Live: version and new files by plain request; result page at 375 px, English and Hebrew, stop box shown, no sideways scroll.

## Not done / known issues
- The downloaded IRS PDF files carry no warning.
- Not tried: a real print dialog, a real phone, Safari, Firefox, a screen reader, a native Hebrew reader, a slow link, offline with the service worker.
- The "For your spouse:" line has a unit test only.
- Small W-2 reader gaps: `docs/IDEAS.md`, end.

## Playbook changes
- Section 7: print in light colours and check without backgrounds; test server caches a failed vendor reply.
- Section 9: owner decisions of 2026-12-23 (warn, never block printing, no "Practice" mark).

## Open decisions (need the owner)
- Read the new English and Hebrew frame sentences (final report of this session).
- Older owner items: OWNER DESK, section "ZimplyTax, 2026-12-17", plus DNS record (`docs/old-address.md`), Hebrew reader, E2 header, HSTS.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: ~/Claude Code/ZimplyTax
> This handoff is not on main yet: start the new branch from origin/claude/zt-scope-handoff.
> Read CLAUDE.md, docs/HANDOFF.md and docs/IDEAS.md. Build ZT-CASES: ten worked cases for the reviewer (first in order after ZT-SCOPE, unless the owner picks another).
> Done when: ten fictional cases with hand-checked figures are written and the golden tests pass. Out of scope: new tax rules and new forms.
