# Handoff: 2026-12-22 (ZT-ONE)

## Shipped
- ZT-ONE on branch `feat/zt-one` (merge commit: `git log` on `main`). The five W-2 amounts each have their own screen; Back and the wide-screen side list keep a typed amount on every one-question money screen. "W-2" no longer breaks at its hyphen in a question heading.
- Username removed from current files: `docs/` text now uses `~/`, the three `docs/audit-shots/*.py` scripts find the repository from their own location. History is unchanged (owner decision).

## Verified
- `scripts/verify_one.py` (English and Hebrew, 375 and 1440 px, in CI) passes on the new code and fails on the old code.
- Same five amounts typed on old and new code: stored answers and result text are identical in both languages at both widths.
- The three audit scripts run from their new paths (exit 0).
- Node-only tests (`test_vault_fixture`, `test_crypto_proof`, `test_idlelock`) cannot run here (no Node): CI is their proof.

## Not done / known issues
- The browser's own Back button still drops an amount that was typed and not sent (as before).
- An amount left half typed through the side list is kept (as "Save and continue later" already does); Next then skips that box, and the review page lists it.
- UNKNOWN: a real phone, a screen reader by hand, a native Hebrew reader.
- The photo button sits between the question and the amount field, as on the old page.
- The form-map checks need `/usr/bin/python3` on this Mac (it has pypdf).
- At 200% text on a phone the sticky Next button covers the amount field until it gets focus; forms page scrolls sideways at 200% text (both in the backlog, `docs/PLAN.md`).
- `verify_update.py` failed 5 of 206 once inside the full local run and passed 206 of 206 alone on the same code.

## Playbook changes
- None.

## Open decisions (need the owner)
1. Keep the photo button above the amount field on box 1, or move it under Next? Recommended: keep, people find it before they type.
- Older owner items: OWNER DESK, section "ZimplyTax, 2026-12-17" (ZT17-1 to ZT17-8), plus DNS record (`docs/old-address.md`), Hebrew reader, E2 header, HSTS.
- Branches `feat/zt-hebrew-live`, `feat/15-plan-decisions`, `feat/p3-real-404` hold nothing unshipped except three `og:image` lines (in the backlog). Delete only after the owner's yes.

## Also 2026-12-22 (secret scan, branch `feat/secret-scan`)
- gitleaks 8.30.1 scans the full git history on every PR and push (`.github/workflows/secret-scan.yml`); `scripts/test_secret_scan.sh` proves it can fail.
- Measured: 4 findings in history, all the same harmless line (the SHA-256 of `css/tokens.css`). One narrow exception in `.gitleaks.toml`.
- Browser proofs not run locally for this change: nothing under `site/` changed.
- Playbook changes: section 4 step 6 (local scan), section 7 (gitleaks `paths` trap).

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: ~/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/HANDOFF.md and section 6 of docs/DESIGN-MASTER.md. Build the next queued slice the owner picks (DM-TOKENS is the smallest).
> Done when: the slice's own "done" column is met, with proofs green. Out of scope: tax rules, filing advice, DNS.
