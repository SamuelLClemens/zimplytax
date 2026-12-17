# Handoff: 2026-12-17 (master 5, slice ZT-FIT)

## Shipped
- Calendar: the month is above "Earlier" and "Later" on a phone, every button stays on the screen at 100 to 200% text, the week starts on Sunday.
- Hebrew: no English words before the page is ready (`site/js/lang.js`), dates in Hebrew words and order, guard against English dates in `scripts/check_i18n.py`.
- The "Opened your answers saved on" date uses the person's own clock, not UTC.

## Verified
- `scripts/verify_fit.py` (new, in CI): 375 px, 12 months, 5 text sizes, both languages; 5 slow loads per language.
- UNKNOWN: a real phone; the Hebrew wording has had no native reader.

## Not done / known issues
- The form-map checks need `/usr/bin/python3` on this Mac (it has pypdf); the default `python3` does not.
- Owner items: OWNER DESK, section "ZimplyTax, 2026-12-17" (ZT17-1 to ZT17-8), plus DNS record (`docs/old-address.md`), Hebrew reader, E2 header, HSTS.
- Branches `feat/zt-hebrew-live`, `feat/15-plan-decisions`, `feat/p3-real-404` hold nothing unshipped except three `og:image` lines (in the backlog). Delete only after the owner's yes.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/HANDOFF.md and the section "ZT-JOY" in docs/ROUND-2.md. Build ZT-JOY only.
> Done when: the criteria in that section are proven in both languages and the PR is merged with CI green. Out of scope: filing advice and refund wording, G1, G2, CSP, DNS.
