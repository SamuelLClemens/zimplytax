# Handoff: 2026-12-22 (DM-TOKENS)

## Shipped
- DM-TOKENS on branch `feat/dm-tokens` (merge commit: `git log` on `main`). `app.css` has no hex colour; `tokens.css` adds `--danger`, `--good`, `--warn`, `--on-mint`, `--on-sky`, plus `--on-sun` and `--paper` for two more hex colours. No visible change. `test_contrast.py` checks the new pairs.
- Owner decision 2026-12-22: the W-2 photo button stays above the amount field on box 1.

## Verified
- 48 screenshots before (`origin/main`) and after: identical byte for byte. English and Hebrew, 375 and 1440 px, light and dark; welcome, open explain bubble, review with missing answers, result (money back and owed), W-2 photo cut-out. Two "before" runs were also identical.
- Computed colours of the six changed selectors: 48 of 48 records equal. No dark-mode difference.
- Contrast: lowest new pair 4.98 (`--good` on `--bg`, light).
- 34 local guards and browser proofs exit 0. Secret scan: self-test passes, no leaks in 184 commits.
- Node-only tests cannot run here (no Node): CI is their proof.

## Not done / known issues
- `--on-mint` has no use yet: no text sits on a mint fill.
- UNKNOWN: a real phone, a screen reader by hand, a native Hebrew reader.
- From ZT-ONE: the browser's Back button drops a typed, unsent amount; at 200% text the sticky Next button covers the amount field until focus and the forms page scrolls sideways (`docs/PLAN.md`).
- The form-map checks need `/usr/bin/python3` on this Mac (it has pypdf).

## Playbook changes
- Section 9: photo button stays above the field (2026-12-22).

## Open decisions (need the owner)
- Older owner items: OWNER DESK, section "ZimplyTax, 2026-12-17" (ZT17-1 to ZT17-8), plus DNS record (`docs/old-address.md`), Hebrew reader, E2 header, HSTS.
- Branches `feat/zt-hebrew-live`, `feat/15-plan-decisions`, `feat/p3-real-404` hold nothing unshipped except three `og:image` lines (in the backlog). Delete only after the owner's yes.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: ~/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/HANDOFF.md and section 7 of docs/DESIGN-MASTER.md. Build the next queued slice the owner picks.
> Done when: the slice's own "done" column is met, with proofs green. Out of scope: tax rules, filing advice, DNS.
