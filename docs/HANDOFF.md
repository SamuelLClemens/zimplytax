# Handoff

## 2026-12-03: kickoff and hosting decision
- Shipped (local, not committed yet): `CLAUDE.md`, `docs/PLAN.md`, `docs/tax-rules-2026.md`
  (sourced 2026 rules, 49 links, open items UNVERIFIED), guards (`scripts/check.py`,
  `scripts/build-manifest.py`, `.github/workflows/guards.yml`), `.claude/launch.json`.
- Owner decided: own repo and build, live at `https://zimplytax.zimpost.com/` on its own
  Cloudflare Pages project (publishes `site/`); ZimPost only links to it; zimplytax.com later.
- The earlier "inside ZimPost as `site/tax/`" design is dropped; ZimPost PR 25 keeps a pointer only.
- Verified: `python3 scripts/check.py` passes; planted syntax error and em dash make it fail.
- Open: GitHub repo (private) and first commit; G1 legal, G2 tax professional, G3 final 2026
  PDFs, G4 zimplytax.com, G5 Cloudflare project and subdomain, G6 GitHub Actions.

## Next: slice T1, skeleton that deploys
Needs the GitHub repo first (owner step). Open a new session in `/Users/zim/Claude Code/ZimplyTax`
on Sonnet and paste:

```
/slice
Slice T1 of docs/PLAN.md: skeleton that deploys. Everything shipped goes in site/. Build
site/index.html with the CSP meta from the plan, css/tokens.css (bright playful palette, light
and dark), css/app.css, js/app.js router, js/screens/welcome.js with a friendly guide character
(SVG file in icons/), the name "ZimplyTax" and a "Let's start" button, a "Practice version, not
for filing yet" banner, a visible version line, sw.js reading asset-manifest.json, an update
banner on return to the app that never reloads by itself, manifest.webmanifest with relative
start_url and scope. Add the network-call guard to scripts/check.py. Verify with headless Chrome
at 1440 and 375, offline reload, a same-origin-only network log, and the guard failing on a
planted outside fetch. Branch feat/1-skeleton, PR. Then walk the owner through G5 (Cloudflare
Pages project from this repo, output site, no build command, custom domain
zimplytax.zimpost.com) one tiny step per message, and add the "ZimplyTax" link in ZimPost by a
separate PR in /Users/zim/Claude Code/MyDay. Then /handoff. Start no other sessions.
```
