# Handoff: 2026-12-17 (master 5, slice ZT-KEEP)

## Shipped
- ZT-KEEP: the browser asks before a reload or a closed tab while answers are not saved; "Save and continue later" on all 15 question pages; one sentence after a reload that dropped answers; a passcode change with an autosave running no longer leaves the old passcode working. Rules: `docs/storage.md`.
- Round two scores and plan: `docs/ROUND-2.md` (fun and delight 5, psychology 4).

## Verified
- `scripts/verify_keep.py` (new, in CI): 375 px, English and Hebrew, all done criteria. Screenshots looked at.
- Red run: with the old `vault.js`, 3 of the new cases in `scripts/test_store.js` fail (old passcode still opens, new passcode misses the newest answers, a write after a lock).
- UNKNOWN: a real phone. Safari on a phone may skip the browser question; the sentence after the reload covers that case.

## Not done / known issues
- The form-map checks need `/usr/bin/python3` on this Mac (it has pypdf); the default `python3` does not.
- Owner items: OWNER DESK, section "ZimplyTax, 2026-12-17" (ZT17-1 to ZT17-8), plus DNS record (`docs/old-address.md`), Hebrew reader, E2 header, HSTS.
- Branches `feat/zt-hebrew-live`, `feat/15-plan-decisions`, `feat/p3-real-404` hold nothing unshipped except three `og:image` lines (in the backlog). Delete only after the owner's yes.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/HANDOFF.md and the section "ZT-HONEST" at the end of docs/PLAN.md. Build ZT-HONEST only.
> Done when: the criteria in that section are proven at 375 and 1440 px and the PR is merged with CI green. Out of scope: filing advice and refund wording, G1, G2, CSP, DNS.
