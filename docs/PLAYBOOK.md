# Playbook: ZimplyTax

Loaded every session through `@docs/PLAYBOOK.md` in `CLAUDE.md`. It is this project's working
tool: follow it, and add to it. Max 100 lines; move detail into a `docs/` file and link it.

## How to use it
- Start: it is already in context. Follow section 1, then the read map (section 2). Do not explore.
- During: the same turn the owner states an idea, decision or rule, write it down (section 9).
- A trap hit twice, or a command that took trial and error: one dated line in section 7.
- End: `/handoff` lists what changed in this file. The owner has the final say on every decision.

## 1. Start of session
1. Model and effort question first (global rule 2). No reads before the answer.
2. Read plan limits. Weekly use above 70 percent: say so in one line.
3. Read `docs/HANDOFF.md` and the slice entry in `docs/PLAN.md`. Design slice: read `docs/DESIGN.md` first.
4. `git fetch`, `git branch --show-current`, `git status`. Branch `feat/*`, never `main`.

## 2. Read map (read only this, skip the rest)
- A tax figure or rule: `docs/tax-rules-2026.md`, `site/data/tax-2026.json`, `site/js/tax/`, `scripts/test_engine.js`.
- Design: `docs/DESIGN.md` first. Interview: `site/data/interview.json`.
- Outage or rollback: `docs/rollback-and-backup.md`. A slice: its entry in `docs/PLAN.md`.
- Skip: `site/js/vendor/`, `site/forms/2026/*.pdf`.

## 3. Run it locally
```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory site
```
Or the `.claude/launch.json` entry `zimplytax`.

## 4. Before any push (local, in this order)
1. `python3 scripts/check.py` (parse, size, bytes, manifest, network, dashes, vendor).
2. Engine: `jsc -m scripts/test_engine.js` (no Node here). Every engine change needs golden tests.
3. Shell proof: `python3 -I scripts/verify_shell.py site OUT_DIR` (tool sandbox off; drivers in
   `~/Library/Caches/nomadic-audit/`): 375 and 1440 px, light and dark, offline reload, update flow, net log.
4. Offline proof: load once, go offline, reload, finish a full fictional interview.
5. Privacy proof: the network log of a full run shows only same-origin requests.
6. Secret scan: `scripts/test_secret_scan.sh GITLEAKS` then `GITLEAKS git --redact --log-opts=--all .`, where GITLEAKS is
   `~/Library/Caches/nomadic-audit/tools/gitleaks-8.30.1/gitleaks` (v8.30.1, pinned in `.github/workflows/secret-scan.yml`).

## 5. Release or deploy
- Any shipped file change: `python3 scripts/build-manifest.py`.
- CSP change needs a decision entry in `docs/PLAN.md` first.
- Every tax figure lives in `site/data/tax-2026.json` with a source URL; unsourced rules are UNVERIFIED and do not ship.
- Never change DNS without the owner's yes. The old address must answer before anyone is told to move.

## 6. Push, PR, merge
1. One push per finished slice (global rule 5b).
2. PR green and mergeable (`git fetch`, `gh pr view`), then `gh pr merge N --squash --delete-branch`.
3. `git checkout main && git pull --ff-only && git fetch -p`; delete merged local branches.
4. `site/asset-manifest.json` is a hot line: branches that change shipped files are stacked.

## 7. Traps and lessons (dated, newest last)
- 2026-12-22: gitleaks skips a whole file when an allowlist has `paths`, even with `condition = "AND"`. Use `targetRules` plus a line `regexes`; `scripts/test_secret_scan.sh` proves it.
- Entries before 2026-12-18 are undated.
- Browser pane is always hidden: headless Chrome over CDP for screens.
- Real taxpayer data never enters fixtures, tests, logs, screenshots or commits.
- IRS PDF field names change yearly: field maps come from the real final PDFs.
- Updates never reload while a field holds unsaved text.
- 2026-12-19: Tax slices list edge cases: tax-year rollover, rounding, missing or partial income, any figure without a source link. Before launch run /security-review; keep entered financial data out of logs, URLs and analytics. Source: one video (tool radar, global rules section 11), ESTIMATED; vet any plugin before install and ask the owner first.
- 2026-12-20: proofs that move the clock override `Date.now` in the page (`verify_idle.py`); a top-level `const` in injected helper code fails on the second injection into the same document, so guard with `window.x ||=`. `c.go(reload=True)` reloads the current URL, not a new hash: navigate to the hash first.
- 2026-12-20: `scripts/headers_server.py` now applies every path block of `site/_headers` (Cache-Control rules). Speed: `scripts/measure_vitals.py A B 5`, interleaved, quote medians with noise. Details: `docs/performance-delivery.md`.
- 2026-12-22: `caffeinate` must outlast the whole local proof suite (about 25 minutes): when it expired, `verify_update.py` gave 14 false failures. On the forms page, what can be drawn without a download is drawn first, so nothing moves later (`scripts/verify_calm.py`).
- 2026-12-23: a save that lacks a new question opens on the check screen ("A few answers are still missing"), not on the question itself. Browser proofs follow that route, and wait for the end state instead of a fixed delay.
- 2026-12-30: a tab still open on the old release can load a new screen file with old helpers. A new name imported from an existing helper can break that tab: compare the imports with the live release before a push.
- 2026-12-30: a new question that no figure needs must not hold back the result. An unanswered list hid the other warnings (FBAR) of a finished older save.
- 2026-12-30: run `scripts/test_*.js` with `node` (`~/.local/bin/node`, v22): `jsc` exits 0 even when a Node-only test throws, and this replaces "no Node here". `check_form_maps.py` needs `/usr/bin/python3` without `-I` (pypdf is in its user site).
- 2026-12-30: `pgrep -f "Google Chrome.*--headless"` also matches other chats' wait loops (the text is in their command line), so the loops can wait for each other for hours. Use `pgrep -f "^/Applications/Google Chrome.app.*--headless"`.
- 2026-12-30: `verify_shell.py` exits 0 even when a check fails: read its `N of M passed` line, not the exit code.

## 8. Needs the owner
- GitHub, Cloudflare, domain steps: the owner, one tiny step per message, exact link, field and value table.
- The practice banner stays until the owner signs off gates G1 and G2 (`docs/PLAN.md`).
- The owner decides everything. Legal, HR or contract points: Claude gives no advice, presents neutral options, and the decision is recorded with its date (section 9).

## 9. Keep list (never lose anything)
- Backlog file: `docs/PLAN.md`. Every idea or feature the owner mentions is written there in the same
  turn. An entry leaves only when it ships (note the PR) or the owner drops it in words.
- Decisions (date, decision):
  - 2026-12-18: every project has this playbook; the owner has the final say on every decision (global rules).
  - 2026-12-12: zimplytax.zimpost.com does not resolve; the owner restores it (ZT-A4) before anyone is told to move.
  - 2026-12-04: Claude merges its own PR once CI is green.
  - The practice banner stays until the owner signs off gates G1 and G2 (`docs/PLAN.md`).
  - 2026-12-20: owner security decisions (ZT-S2): idle lock after 10 minutes (hidden or idle) that never loses typed input; new and re-saved records use 1,000,000 PBKDF2 iterations (older saves still open and are upgraded when opened); a one-line password manager hint on the save screen; locked forms PDF studied only (`docs/locked-pdf-study.md`, no code). Claude gives no legal advice; wording is the owner's to edit.
  - 2026-12-22: old score and audit files live in the owner's private folder `reports/old-score-files-2026-12-22/zimplytax/`, not in this repository. A document that names one means that copy. Never commit a new score or audit report here.
  - 2026-12-22: the W-2 photo button stays above the amount field on box 1.
  - 2026-12-25: owner grill: a private helper for the owner and family, English and Hebrew only. Order: tax correctness, a phone test, ZT-TRACE, the start page. ZimplyTax works after Zimpost and be4now (`docs/PLAN.md`).
  - 2026-12-28 (owner, relayed by the CEO chat): "nothing can get lost". Every release keeps all saved entries and settings on installed copies. Prove it by an upgrade from the version that is live, and say so in the report.
- Open threads: locked PDF (owner picks library and passcode behaviour before any build).

## 10. End of session
Run `/handoff`. Put new lessons in section 7, new decisions in section 9, and name each change in
the handoff under "Playbook changes".
