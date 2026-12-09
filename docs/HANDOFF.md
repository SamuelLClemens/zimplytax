# Handoff: 2026-12-08 (ZT-PRIOR design; ZT-P7 sources; ZT-P6; ZT-P9; ZT-UNLOCK; ZT-P10; ZT-P2; ZT-P4)

## ZT-A5 (sources register, docs only)
- `docs/tax-rules-2026.md` section 10.1 lists every figure the engine uses (37 sourced lines): 18 meet the owner bar of 10 independent publishers, 19 are ESTIMATED against it (weakest: Israeli city limits 1, Tax Table rule 0). Counts are per publisher, IRS pages count once; a page counts only if opened and the figure seen.
- No source disagreed with a value in the code. One source pointer is wrong (`feie.defaultHousingDaily` cites a notice that does not print 109.23). `sourceStatus` in the JSON is now stale for the groups that meet the bar. Both are on the owner desk "ZimplyTax ZT-A5"; fixing them touches `site/` (ZT-A1).
- Not verified: non-IRS pages were read through a summary fetch tool, so those counts need the planned Opus review before they are quoted. Nothing under `site/` or `scripts/` changed.

## ZT-PY1 (latest)
- The forms screen now ends with a "Keep this file for next year" panel: plain line, passcode reminder, button to the existing backup download on the save screen (`#/save`). No new storage. ZT-KEEP (PR 69) had already added the same panel on the save screen.
- Proof: `scripts/verify_interview.py site OUT` ALL PASS at 1440 and 375 px (panel, 44 px tap target, no horizontal scroll, 58 requests all same-origin); `jsc -m scripts/test_keep.js` passes. Run it with `site` as the first argument, not the repo root. Next: ZT-PY2 (after ZT-U1).

## ZT-PRIOR (design only)
- `docs/prior-year-design.md`: start next year from last year's forms. The encrypted backup file is the main path; PDFs and photos are read on the device only, in a Worker with caps; values are kept, never files or identity data; each carried value needs Keep, Change or Remove. Build slices ZT-PY1 to ZT-PY7 and the "Owner decisions of 2026-12-08" section are in `docs/PLAN.md` (ZT-STAMP PR 64 and ZT-12M PR 65 shipped).
- Verified: `check.py` ok; no em dash; Form 2555 lines 6a to 6d read from the repo PDF. Docs only, nothing renders.
- Not done: no carry rule (T10 to T15) reaches the 10-source bar; it must before ZT-PY4 uses them. Owner questions 1 to 4 and legal points L-PY1 to L-PY5 are on the desk, "ZimplyTax ZT-PRIOR".

## ZT-P7 (sources for the 7 short groups)
- Six of the seven short groups now have 3 or more independent official sources; links and read dates are in `docs/tax-rules-2026.md` section 10, status in `site/data/tax-2026.json` `sourceStatus`.
- Two lines stay ESTIMATED (fewer than 3 documents exist): Israeli city housing limits (only Notice 2026-25) and the Tax Table (only Publication 1040 (2026), cover date Aug 28, 2026; all 2,062 rows x 4 statuses agree with the engine rule). They show on the result screen as "Marked ESTIMATED" (flags `HOUSING_CITY_LIMIT_ESTIMATED`, `TAX_TABLE_2026_INFERRED`, level `estimated`, no effect on needsReview).
- No figure changed; no source disagreed. Owner questions 1 and 2 (keep or lift each label) are on the desk, "ZimplyTax ZT-P7".
- Tests: `scripts/test_sources.js` (CI step, jsc and node), `scripts/golden/table-2026.json` (101 printed amounts). Real-screen proof `scripts/verify_estimated.py`: 42 of 42 at 375 and 1440 px.
- Not verified: statute pages (IRC 911, 3101, 3102) could not be fetched; the 2026 Form 1040 instructions draft was not read (it reprints the same table). `node` is not installed here, so the new test ran under `jsc` only; CI runs it under node.

## ZT-P6
- Footer shows the running release; `sw.js` install checks every file hash all or nothing (details in git, PR 63).

## ZT-P9
- Added `.github/workflows/uptime.yml` (hourly and on demand; checks https://zimplytax.com/ start page and `asset-manifest.json`; one `uptime` issue on failure, closed on recovery; permissions: contents read, issues write; actions pinned by SHA), `scripts/uptime_check.py`, `scripts/test_uptime_check.py` (failure path against a local server, run in `guards.yml`) and `docs/rollback-and-backup.md` (linked from CLAUDE.md). No shipped app file changed.
- Not exercised for real: opening and closing the issue, the Cloudflare rollback click path, the mirror restore. Scheduled runs pause after 60 days without repo activity.

## ZT-UNLOCK (design only)
- `docs/unlock-design.md` and the PLAN section "Unlock with a passkey (ZT-U)". Owner decisions 1 to 4 are on the desk. Next: ZT-KEEP, then ZT-U0, ZT-U1.

## Shipped earlier today
- ZT-P2 error screen (PR 52, 126f0c9); ZT-P4 browser proofs in CI (PR 53, ba415a8); ZT-P10 docs hygiene.
- CI: `guards.yml` job `guards` runs `check.py`, form map checks and every `scripts/test_*.js` listed there; job `proofs` runs the browser proofs on Chrome.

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
