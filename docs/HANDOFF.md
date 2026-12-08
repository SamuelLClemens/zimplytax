# Handoff: 2026-12-08 (ZT-P6 version line and install hash check; ZT-P9 uptime and rollback note; ZT-UNLOCK design; ZT-P10 docs hygiene; ZT-P2 and ZT-P4 merged earlier today)

## ZT-P6 (latest)
- The footer shows the running release (from the controlling worker URL), plus a note when a newer one is installing or failed its file check. Backlog R done.
- `sw.js` install fetches every file, checks its full SHA-256 and the release id against `asset-manifest.json`, then stores all or nothing; a mismatch keeps the previous copy. The PDF library is hash-checked and no longer cached from an unchecked first use. Backlog E5 done.
- `scripts/build-manifest.py` now writes full hashes and a `vendor` map (`compute(site)` takes a folder). Tests: `scripts/test_sw_install.js` (matching, tampered, old copy updating; in CI) and the tamper step in `scripts/verify_shell.py` (61 of 61, three runs, 375 and 1440 screens read).
- Not covered: the picture reader (tesseract) is cached on first use without a hash check. If Cloudflare ever rewrites `index.html` at the edge, installs would refuse (live bytes matched on 2026-12-08).

## ZT-P9
- Added `.github/workflows/uptime.yml` (hourly and on demand; checks https://zimplytax.com/ start page and `asset-manifest.json`; one `uptime` issue on failure, closed on recovery; permissions: contents read, issues write; actions pinned by SHA), `scripts/uptime_check.py`, `scripts/test_uptime_check.py` (failure path against a local server, run in `guards.yml`) and `docs/rollback-and-backup.md` (linked from CLAUDE.md). No shipped app file changed.
- Not exercised for real: opening and closing the issue, the Cloudflare rollback click path, the mirror restore. Scheduled runs pause after 60 days without repo activity.

## ZT-UNLOCK (design only)
- Shipped `docs/unlock-design.md` and the `docs/PLAN.md` section "Unlock with a passkey (ZT-U)":
  passcode stays a mandatory slot, up to 5 WebAuthn PRF passkey slots, no fake Face ID gate.
- Verified: `scripts/check.py` all ok; no em dash. Facts with fewer than 3 sources are ESTIMATED.
- Owner decisions 1 to 4 are on the desk (`reports/owner-desk-2026-12-08.md`, "ZimplyTax ZT-UNLOCK").
- Next: ZT-KEEP (can go first), then ZT-U0 device spike on the owner's devices, then ZT-U1.

## Shipped
- ZT-P2, honest error screen for failed loads, calculations and saves (backlog F) | PR 52 | merge commit 126f0c9.
- ZT-P4, browser proofs and the form map check run in CI (`.github/workflows/guards.yml`, job `proofs`) | PR 53 | merge commit ba415a8.
- ZT-P10, documentation only: the stale CLAUDE.md line about GitHub Actions is fixed, this handoff is rewritten, and the stale branches and worktrees are listed below for the owner. No source, test, workflow or tax figure changed. Checked against the repository on `main` at ba415a8.

## Verification of the shipped slices
- `guards.yml` job `guards` runs `scripts/check.py`, `scripts/check_form_maps.py`, `scripts/test_form_maps_check.py` and the `scripts/test_*.js` files listed in the workflow (engine, Form 2555, optimizer, encrypted save, forms, Form 8938, interview, passcode hint, Form 2555 text, W-2 reader, error text).
- `guards.yml` job `proofs` runs on Chrome: shell, interview, W-2 reader, encrypted save, forms and polish proofs. The output is kept as the `proof-output` artifact.
- Each PR shows these jobs as checks; a PR merges only when they are green.

## Not done / known issues
- Open P3 work (real 404, sitemap, canonical link, share card) sits in PR 54 (`feat/p3-real-404`) and PR 55 (`feat/zt-p3-404-sitemap-card`). Both are open and owned by other sessions; do not merge or rebase them from here.
- `docs/PLAN.md` item Q (CLAUDE.md wording about GitHub Actions) is resolved by the CLAUDE.md edit of this slice; the PLAN entry itself was not edited here.
- `verify_store.py` and `verify_polish.py` serve the repository root with plain `http.server` (no `_headers`), so the CSP header is not applied to those runs. `verify_w2.py` and `verify_interview.py` apply the header locally through `scripts/headers_server.py`.
- Blocked: G1 and G2 (legal and tax professional sign-off), G3 (Form 1116 2026 edition), T10 launch gate. The practice banner stays.

## Open decisions (need the owner)
- Cloudflare Web Analytics: the live page still loads `static.cloudflareinsights.com/beacon.min.js` (injected by Pages). The CSP blocks it, so no data leaves, but it conflicts with the no-analytics promise. Owner step: Cloudflare dashboard, Workers and Pages, project `zimplytax`, Settings, Web Analytics, set to off. Then a live re-check.
- G1 reviewer (Omer Hanegbi or Omri Siri), G2 reviewer, passcode minimum (backlog E4), Form 8938 PDF, and the HSTS period (ZT-P12).

## Stale branches and worktrees (for owner approval; nothing deleted in this slice)
Checked with `git fetch -p origin` and `git branch --merged origin/main` on 2026-12-08.

Local branches that are fully merged into `origin/main` and have no open pull request:
- `claude/audit-2026-12-04-bd7ce6` (worktree `audit-2026-12-04-bd7ce6`, detached HEAD at 9a9cb96)
- `claude/heuristic-cori-15132d`
- `claude/hopeful-cartwright-a0df50`
- `claude/kind-antonelli-7f4e96`

Branches whose pull request is already merged (squash merges, so Git does not show them as merged):
- `feat/handoff-zt` (PR 50)
- `feat/x1-overtime` (PR 49)

Remote branch with no pull request found in the last eight pull requests of `gh pr list`:
- `origin/feat/15-plan-decisions` (last commit 2026-12-04). The owner or the next session must confirm its status before deletion.

Worktree with a detached HEAD, no open pull request:
- `nice-pare-afb444` (detached at e57ef29)

Kept on purpose (in use or open pull request):
- `feat/p3-real-404` with worktree `loving-shaw-630ba4` (PR 54, open)
- `feat/zt-p3-404-sitemap-card` with worktree `zt-p3-6060bb` (PR 55, open)
- `claude/zt-p3-6060bb` is merged into `origin/main`, but its worktree is in use by another session. Remove it only after that session ends.
- `claude/zt-p10-docs-0e49b0` (this session, until its PR is merged)

## Next session prompt
> Model: Sonnet. Effort: medium.
> Read CLAUDE.md and docs/HANDOFF.md, then `reports/week-2026-12-08/slices-remaining.md`, row ZT-P6. Take ZT-P6 only: show the running version and verify file hashes at install (`sw.js`, `update.js`, version line). Done when: PR merged on green and checked at 375 and 1440 px. Out of scope: G1, G2, CSP changes, any rule without a source.
