# Handoff: 2026-12-17 (master 5, slice ZT-HONEST)

## Shipped
- Progress says "Part N of 5" on every page, for every person, and never goes back.
- Result: a tie is "the same amount"; the confetti stays in the bear's band and ends with the screen; ways that cannot be used share one card with the reason once and a link to the 12-month question; coral frames only for duties.
- Sources: `docs/source-register.json` (one row per figure) and the CI guard `scripts/check_sources.py`: 3 publishers, or ESTIMATED in both languages. Notes in `docs/tax-rules-2026.md` section 10.2.

## Verified
- `scripts/verify_honest.py` (new, in CI): two invented persons, English at 375 and 1440 px, Hebrew at 375 px, light and dark. Screenshots looked at.
- UNKNOWN: a real phone; the Hebrew wording has had no native reader; the source counts have had no second reviewer.

## Not done / known issues
- The form-map checks need `/usr/bin/python3` on this Mac (it has pypdf); the default `python3` does not.
- Owner items: OWNER DESK, section "ZimplyTax, 2026-12-17" (ZT17-1 to ZT17-8), plus DNS record (`docs/old-address.md`), Hebrew reader, E2 header, HSTS.
- Branches `feat/zt-hebrew-live`, `feat/15-plan-decisions`, `feat/p3-real-404` hold nothing unshipped except three `og:image` lines (in the backlog). Delete only after the owner's yes.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/HANDOFF.md and the section "ZT-FIT" at the end of docs/PLAN.md. Build ZT-FIT only, then ZT-JOY (docs/ROUND-2.md) in its own PR.
> Done when: the criteria in that section are proven in both languages and the PR is merged with CI green. Out of scope: filing advice and refund wording, G1, G2, CSP, DNS.
