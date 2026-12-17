# Handoff: 2026-12-17 (master 5, slice ZT-JOY)

## Shipped
- The bear walks along the progress bar past five named stops, with one line of praise when a part is really finished.
- Hard pages (tax home, days test, tax paid to Israel): the bear offers help and changes with the explain bubble.
- A tapped answer settles softly. With reduced motion everything stands still and says the same.

## Verified
- `scripts/verify_joy.py` (new, in CI): every page at 375 px, English light, Hebrew dark, reduced motion, 200% text.
- UNKNOWN: whether real people like it (no tests with people); a real phone; the Hebrew wording has had no native reader.

## Not done / known issues
- The form-map checks need `/usr/bin/python3` on this Mac (it has pypdf); the default `python3` does not.
- Owner items: OWNER DESK, section "ZimplyTax, 2026-12-17" (ZT17-1 to ZT17-8), plus DNS record (`docs/old-address.md`), Hebrew reader, E2 header, HSTS.
- Branches `feat/zt-hebrew-live`, `feat/15-plan-decisions`, `feat/p3-real-404` hold nothing unshipped except three `og:image` lines (in the backlog). Delete only after the owner's yes.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/HANDOFF.md, docs/AUDIT-2026-12-17.md and docs/ROUND-2.md. Score every angle again with the same rubric, plus fun and psychology.
> Done when: the new scores, each with its evidence, are in docs/ and merged with CI green. Out of scope: filing advice and refund wording, G1, G2, CSP, DNS.
