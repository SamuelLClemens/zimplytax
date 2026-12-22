# Handoff: 2026-12-22 (ZT-CALM)

## Shipped
- ZT-CALM on branch `feat/zt-calm` (merge commit: `git log` on `main`). Explain "?" stays in its circle at 200% text; forms page layout shift 0 (was 0.299 English, 0.111 Hebrew); "Delete everything" in the warning colour; release date in the footer (`site/js/release.js`, written by `scripts/build-manifest.py`).

## Verified
- `scripts/verify_calm.py` (English and Hebrew at 375 px, in CI) fails on the old code. All local proofs passed.
- Node-only tests (`test_vault_fixture`, `test_crypto_proof`, `test_idlelock`) cannot run here (no Node): CI is their proof.

## Not done / known issues
- UNKNOWN: a real phone, a screen reader by hand, a native Hebrew reader.
- The footer date is the build day, not the deploy day. After a failed PDF the list's place stays empty on purpose.
- Forms page scrolls sideways at 200% text (backlog in `docs/PLAN.md`).
- The form-map checks need `/usr/bin/python3` on this Mac (it has pypdf); the default `python3` does not.
- Owner items: OWNER DESK, section "ZimplyTax, 2026-12-17" (ZT17-1 to ZT17-8), plus DNS record (`docs/old-address.md`), Hebrew reader, E2 header, HSTS.
- Branches `feat/zt-hebrew-live`, `feat/15-plan-decisions`, `feat/p3-real-404` hold nothing unshipped except three `og:image` lines (in the backlog). Delete only after the owner's yes.

## Also 2026-12-22 (secret scan, branch `feat/secret-scan`)
- gitleaks 8.30.1 scans the full git history on every PR and push (`.github/workflows/secret-scan.yml`); `scripts/test_secret_scan.sh` proves it can fail.
- Measured: 4 findings in history, all the same harmless line (the SHA-256 of `css/tokens.css`). One narrow exception in `.gitleaks.toml`.
- Browser proofs not run locally for this change: nothing under `site/` changed.
- Playbook changes: section 4 step 6 (local scan), section 7 (gitleaks `paths` trap).

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/HANDOFF.md and the ZT-ONE entry in docs/PLAN.md. Build ZT-ONE: the W-2 page asks one amount at a time.
> Done when: each W-2 amount has its own step at 375 px in both languages, with a CI proof. Out of scope: tax rules, filing advice, DNS.
