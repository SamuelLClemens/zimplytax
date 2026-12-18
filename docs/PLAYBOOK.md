# Playbook: ZimplyTax

Loaded every session through `@docs/PLAYBOOK.md` in `CLAUDE.md`. Procedures only; facts and
rules stay in `CLAUDE.md`, the roadmap in `docs/PLAN.md`, the last session in `docs/HANDOFF.md`.
Keep under 80 lines. Change it in the same PR that changes the procedure.

## 1. Start of session
1. Model and effort question first (global rule 2). No reads before the answer.
2. Read plan limits. Weekly use above 70 percent: say so in one line.
3. Read `docs/HANDOFF.md` and the slice entry in `docs/PLAN.md`. Design slice: read `docs/DESIGN.md` first.
4. `git fetch`, `git branch --show-current`, `git status`. Branch `feat/*`, never `main`.

## 2. Run it locally
```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory site
```
Or the `.claude/launch.json` entry `zimplytax`.

## 3. Before any push (local, in this order)
1. `python3 scripts/check.py` (parse, size, bytes, manifest, network, dashes, vendor).
2. Engine: `jsc -m scripts/test_engine.js` (no Node here). Every engine change needs golden tests.
3. Shell proof: `python3 -I scripts/verify_shell.py site OUT_DIR` (tool sandbox off; drivers in
   `~/Library/Caches/nomadic-audit/`): 375 and 1440 px, light and dark, offline reload, update flow, net log.
4. Offline proof: load once, go offline, reload, finish a full fictional interview.
5. Privacy proof: the network log of a full run shows only same-origin requests.

## 4. Release or deploy
- Any shipped file change: `python3 scripts/build-manifest.py`.
- CSP change needs a decision entry in `docs/PLAN.md` first.
- Every tax figure lives in `data/tax-2026.json` with a source URL; unsourced rules are UNVERIFIED and do not ship.
- Never change DNS without the owner's yes. The old address must answer before anyone is told to move.

## 5. Push, PR, merge
1. One push per finished slice (global rule 5b).
2. PR green and mergeable (`git fetch`, `gh pr view`), then `gh pr merge N --squash --delete-branch`.
3. `git checkout main && git pull --ff-only && git fetch -p`; delete merged local branches.
4. `site/asset-manifest.json` is a hot line: branches that change shipped files are stacked.

## 6. Traps seen before
- Browser pane is always hidden: headless Chrome over CDP for screens.
- Real taxpayer data never enters fixtures, tests, logs, screenshots or commits.
- IRS PDF field names change yearly: field maps come from the real final PDFs.
- Updates never reload while a field holds unsaved text.

## 7. Needs the owner
- Legal, disclaimer, liability, refund-promise, trademark: Omer Hanegbi or Omri Siri. The practice banner stays until they sign off.
- GitHub, Cloudflare, domain steps: the owner, one tiny step per message, exact link, field and value table.

## 8. End of session
Run `/handoff`. Add any new lesson to section 6, not to a chat message.
