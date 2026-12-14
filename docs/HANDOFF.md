# Handoff: 2026-12-14 (master 2, week of 2026-12-14)

## Shipped
- ZT-M4 first screen vs leader at 375 px, start button above the fold | PR 89 | 9bcce4b (C12 7; FreeTaxUSA bot check not bypassed, TurboTax measured)
- ZT-M8 shorter run (29 to 15 screens, 65 to 38 taps) and ZT-M7 housing daily pointer (ESTIMATED) | PR 90 | open, CI proofs running when written
- Hebrew live as labelled draft (footer link, draft banner) and old-address record and notice text (`docs/old-address.md`) | branch `feat/zt-hebrew-live` (2 commits, stacked on PR 90, not pushed)

## Verified
- Local for PR 90: check.py, jsc tests, verify_interview ALL PASS, verify_shell 93/93, verify_update 206/206, verify_polish 874/874, a11y tree 156/156, period, spouse, w2, store, forms pass.
- Hebrew branch: check.py, verify_polish 874/874, verify_shell 93/93; 375 px screenshot read (banner, RTL, no sideways scroll).

## Not done / known issues
- Merge PR 90 when `proofs` is green (`gh pr checks 90`), then rebase `feat/zt-hebrew-live` onto main (`git rebase --onto origin/main feat/zt-m8-pages`), rebuild manifest, push once, PR, merge.
- Status lines for PR 90 and Hebrew not yet written to `reports/week-2026-12-14/status/ZimplyTax.md`; control room not told about PR 90 merge.
- ZT-M10 first screen has 74 words (limit 60); notice code for the old host (after owner adds DNS); HSTS is the owner's Cloudflare step (`site/_headers` already sends 15552000, no includeSubDomains); ZT-A17 lazy imports (C13 9).

## Open decisions (owner desk `reports/owner-desk-2026-12-08.md`, section "ZimplyTax, 2026-12-14")
1. Add the DNS record and Pages custom domain from `docs/old-address.md` | recommended: yes.
2. Name a native Hebrew reader | recommended: name one.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md and docs/HANDOFF.md. Finish the merge chain above (PR 90, then Hebrew PR), write status lines, message CONTROL ROOM 2, then ZT-M10 or ZT-A17 by score gain.
> Done when: merged with CI green. Out of scope: G1, G2, CSP, DNS writes.
