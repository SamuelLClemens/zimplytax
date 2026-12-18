# ZimplyTax (project CLAUDE.md)

@docs/PLAYBOOK.md

Single source of truth for this repo. Global rules in `~/.claude/CLAUDE.md` also apply.
Plan and slice roadmap: `docs/PLAN.md`. Last session: `docs/HANDOFF.md`.
Outage and recovery: `docs/rollback-and-backup.md` (hourly uptime check `.github/workflows/uptime.yml`, rollback steps, repository backup).
Sourced tax figures and rules: `docs/tax-rules-2026.md` (every number has a source link).
Design brief for agents (tokens, parts, do and do not, gaps): `docs/DESIGN.md`. Read it before any design slice.

## What it is
A free, private, offline tax app at https://zimplytax.com/ (its own build and Cloudflare Pages
project; ZimPost only links to it). The old address zimplytax.zimpost.com does not resolve (NXDOMAIN,
measured 2026-12-12), so people who saved under it cannot reach that save until the owner restores the
name (desk item, slice ZT-A4). One friendly interview,
then filled official IRS forms to print, sign and mail. Version 1 user: a US citizen or green card
holder who lives in Israel and has W-2 wages from a US employer (working from Israel, partly in
the US, or both). Tax year 2026. Federal only in v1 (first state is Florida: no income tax).
Interview language is simple enough for a 5-year-old, with an "explain it to me" bubble on every
question. Register B (owner, 2026-12-18): calm on money and tax screens, playful only on the welcome
and help screens; one guide character, light and dark mode. Until legal (G1)
and a tax professional (G2) sign off, every screen shows "Practice version, not for filing yet".

## Privacy promise (the product, not a feature)
- No server and no server functions. No data leaves the device. No analytics, no fonts or scripts
  from other hosts.
- CSP enforces it: `connect-src 'self'`, no inline scripts. Changing the CSP needs an entry in
  `docs/PLAN.md` decisions with the reason. `scripts/check.py` also fails on outside `fetch`,
  `XMLHttpRequest`, `sendBeacon`, `WebSocket` and `EventSource` (from slice T1).
- Saving is opt-in only, encrypted with the user's passcode (WebCrypto AES-GCM, PBKDF2), stored
  in IndexedDB `zimplytax` on the device. "Delete everything" is always one tap away.
- W-2 photo OCR runs on the device (self-hosted Tesseract.js, loaded only when used).
- PDFs are filled on the device (self-hosted pdf-lib). No e-file: IRS e-file needs an authorized
  provider. FBAR is online-only, so the app prepares its values, never files it.
- Never put real taxpayer data in fixtures, tests, logs, screenshots, issues or commits.
  Fixtures use invented names, SSN `000-00-0000` style placeholders and round figures.

## Layout (plain ES modules, no build step)
- `site/` is the only folder Cloudflare Pages publishes (output `site`, no build command). Docs,
  scripts and CI stay outside it. Paths below are inside `site/`.
- `index.html` loads `js/app.js` (router, at most 300 lines).
- `js/screens/<name>.js`: one module per screen. `js/lib/`: shared helpers (store, i18n, ui).
- `js/tax/`: the pure tax engine. No DOM, no storage, no network. Input in, numbers out.
- `js/forms/`: PDF field maps and the filler. `forms/2026/*.pdf`: official IRS PDFs.
- `js/vendor/`: pdf-lib, Tesseract.js (exempt from size limits; versions and SHA-256 in
  `docs/PLAN.md`).
- `data/tax-2026.json`: every figure with a `source` URL. `data/interview.json`: question graph.
- `css/tokens.css` (colour, type, spacing, radius, light and dark) and `css/app.css`.
- `sw.js` reads `asset-manifest.json`; its `version` names the cache. Install stores a file only when its SHA-256 matches the manifest (all or nothing).
- Repo root: `scripts/check.py` (guards), `scripts/build-manifest.py`, `scripts/test_engine.js`.

## Hard rules
- Never commit to `main`. Branch `feat/*`, PR, then Claude merges its own PR once CI is green and
  cleans up (owner rule, 2026-12-04). Never bypass a check.
- Accuracy first. Every tax figure lives in `data/tax-2026.json` with a source. No magic numbers
  in `js/tax/`. A rule without an IRS or treaty source is labelled UNVERIFIED in the doc and is
  not shipped.
- Every engine change comes with golden tests in `scripts/test_engine.js` (hand-checked fictional
  returns). A failing golden test blocks the PR. `.github/workflows/guards.yml` runs `check.py`,
  the form map check, the golden tests and the browser proofs on every PR; the PR is mergeable
  only when those checks are green.
- Engine picks the lowest US tax among: FEIE (2555), FTC (1116), FEIE plus FTC on the rest. It
  shows the user why. It never promises a refund amount before the numbers are in.
- The 2026 IRS PDFs and their field names change yearly. Field maps are built from the real final
  PDFs, never guessed. Draft PDFs are labelled draft in the UI.
- Updates never lose typed input: no automatic reload while a field has unsaved text; storage
  changes are additive with schema migrations in `js/lib/store.js`.
- Every shipped file change ships a new manifest: `python3 scripts/build-manifest.py`.
- zimplytax.com is a new origin: on-device saves move only by the encrypted export file. The old
  address must answer again (notice, then redirect) before anyone is told to move; never change DNS
  without the owner's yes.
- No em dashes anywhere (use a comma, colon, period or " - ").
- Legal, disclaimer, liability, refund-promise and trademark questions: the owner decides; Claude gives
  no legal advice, presents neutral options. The practice banner stays until the owner signs off gates G1 and G2.
- Owner steps (GitHub, Cloudflare, domain) are done by the owner, one tiny step per message with
  the exact link and field values. Claude never types or sees passwords or keys.

## Verify (proof, not claims)
- Guards: `python3 scripts/check.py` (parse, size, bytes, manifest, network, dashes, vendor). Must pass
  before a PR.
- Shell proof: `python3 -I scripts/verify_shell.py site OUT_DIR` (needs the tool sandbox off;
  drivers in `~/Library/Caches/nomadic-audit/`). Screens at 375 and 1440 in light and dark,
  offline reload, update flow, and a Chrome net log of every request the app started.
- Engine: `jsc -m scripts/test_engine.js` locally (no Node here), `node` in CI.
- Serve: `python3 -m http.server 8765 --bind 127.0.0.1 --directory site` (or the
  `.claude/launch.json` entry `zimplytax`).
- Screens: headless Chrome over CDP at 1440 and 375 px; the browser pane is always hidden.
- Offline proof: load once, go offline, reload, finish a full fictional interview.
- Privacy proof: the network log of a full run shows only same-origin requests.

## Git
- Stage named files only. Check `git branch --show-current` and `git status` before committing.
- `git fetch` before any claim about merge or PR state. Delete branches after merge.
- `site/asset-manifest.json` is a shared hot line: branches that change shipped files are stacked.
