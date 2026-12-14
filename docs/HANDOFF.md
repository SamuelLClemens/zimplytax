# Handoff: 2026-12-08 (ZT-PRIOR design; ZT-P7 sources; ZT-P6; ZT-P9; ZT-UNLOCK; ZT-P10; ZT-P2; ZT-P4)

## ZT-UPD1 (latest): update delivery proof
- `scripts/verify_update.py` (CI step "Update delivery proof"): older releases rebuilt from git (T1, audit C, before ZT-P6, previous build of this code) are installed, a vault is saved, the current release is served; clean pages update, pages with typed text keep it and show the bar, IndexedDB record byte for byte unchanged, only own caches replaced. 206 of 206 on 2026-12-11 (hosts `zimplytax.zimpost.com` and `zimplytax.com`; `pages.dev` cannot run over http, HSTS preload). Details and past-address list: `docs/update-delivery.md`.
- `sw.js` no longer takes over a page that reports unsaved work (it waits for "Update now"); older pages that do not answer update as before after 1.5 s. No redirect was needed: no address or path ever moved.
- Not verified: live hosts, a real phone (owner desk "ZimplyTax ZT-UPD1"). `verify_shell.py` failed once with a navigation race in its own sleep loop, then passed 93 of 93 twice.

## ZT-A2 (latest): Hebrew and right to left
- All page words now live in `site/data/i18n/{en,he}.json` (685 keys); engine returns codes, `engine-text.js` renders them; `interview.json` holds structure only. Guards `strings` and `i18n-parity` run in `check.py`. Details: `docs/hebrew.md`, figures: `docs/proof-zt-a2.md`.
- Hebrew is a MACHINE DRAFT, unreviewed, shown only at `?lang=he`; English stays the default. Owner question on the desk (ZT-A2). ZT-A12 (hreflang) waits for it.
- Proof: 640 of 640 checks (375 and 1440, en and he), English words 156 screens 0 differ. PR waits for CI (GitHub billing stop 2026-12-10); not merged.

## ZT-PY1 (latest)
- The forms screen now ends with a "Keep this file for next year" panel: plain line, passcode reminder, button to the existing backup download on the save screen (`#/save`). No new storage. ZT-KEEP (PR 69) had already added the same panel on the save screen.
- Proof: `scripts/verify_interview.py site OUT` ALL PASS at 1440 and 375 px (panel, 44 px tap target, no horizontal scroll, 58 requests all same-origin); `jsc -m scripts/test_keep.js` passes. Run it with `site` as the first argument, not the repo root. Next: ZT-PY2 (after ZT-U1).

## ZT-PRIOR (design only)
- `docs/prior-year-design.md`: start next year from last year's forms. The encrypted backup file is the main path; PDFs and photos are read on the device only, in a Worker with caps; values are kept, never files or identity data; each carried value needs Keep, Change or Remove. Build slices ZT-PY1 to ZT-PY7 and the "Owner decisions of 2026-12-08" section are in `docs/PLAN.md` (ZT-STAMP PR 64 and ZT-12M PR 65 shipped).
- Verified: `check.py` ok; no em dash; Form 2555 lines 6a to 6d read from the repo PDF. Docs only, nothing renders.
- Not done: no carry rule (T10 to T15) reaches the 10-source bar; it must before ZT-PY4 uses them. Owner questions 1 to 4 and legal points L-PY1 to L-PY5 are on the desk, "ZimplyTax ZT-PRIOR".

## Not done / known issues
- Open P3 work: PR 54 and PR 55 (other sessions; do not merge or rebase from here).
- `verify_store.py` and `verify_polish.py` serve without `_headers`, so the CSP header is not applied to those runs.
- Blocked: G1, G2 (legal and tax professional sign-off), G3 (Form 1116 2026 edition). The practice banner stays.

## Open decisions (need the owner)
- Cloudflare Web Analytics: the live page still loads the beacon (the CSP blocks it). Owner step: Cloudflare, project `zimplytax`, Settings, Web Analytics, off.
- G1 reviewer (Omer Hanegbi or Omri Siri), G2 reviewer, Form 8938 PDF, HSTS period, the two ESTIMATED labels (desk, ZT-P7).
- ZT-PRIOR questions 1 to 4 (desk). Recommended: keep last year plus carry numbers; backup file and photos first, other programs' PDFs later; "Keep all" for the app's own file; keep in the backup file plus the device if saved.

## Stale branches (owner approves deletion; checked 2026-12-08, nothing deleted)
- Merged, no PR: `claude/audit-2026-12-04-bd7ce6`, `claude/heuristic-cori-15132d`, `claude/hopeful-cartwright-a0df50`, `claude/kind-antonelli-7f4e96`; squash-merged: `feat/handoff-zt`, `feat/x1-overtime`.
- Remote with no PR: `origin/feat/15-plan-decisions`. Detached worktree `nice-pare-afb444`.
- Keep: `feat/p3-real-404`, `feat/zt-p3-404-sitemap-card` (open PRs), and worktrees in use.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Read CLAUDE.md and docs/HANDOFF.md, then `reports/week-2026-12-08/slices-remaining.md` for the next ZimplyTax row (ZT-PY1 when the week plan reaches it: the forms screen offers the encrypted backup with a "keep this file for next year" line). Out of scope: G1, G2, CSP changes, any rule without 3 sources, PDF reading.
