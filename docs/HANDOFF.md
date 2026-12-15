# Handoff: 2026-12-15 (master 4, week of 2026-12-14)

## Shipped
- ZT-A17 lazy imports and ZT-A9 proofs (PR 96, f63f8f7); then backlog G: named day constants in feie.js (this PR)

## Verified
- check.py 11 of 11 (new `lazy` guard); shell 93/93 (375 and 1440, offline reload), interview, spouse, w2, store, forms, a11y tree, return, fuzz, i18n, period pass; polish 5 of 5 in a row; update 206/206 (run alone).

## Not done / known issues
- Run proofs one at a time on a laptop: two at once made verify_update time out.
- Open owner items unchanged: DNS record (`docs/old-address.md`), native Hebrew reader, E2 header, HSTS.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/PLAN.md section 2 and docs/HANDOFF.md. Take the next row by score gain that needs no owner yes (audit backlog K, M, N, P, Q).
> Done when: merged with CI green. Out of scope: G1, G2, CSP, DNS writes.
