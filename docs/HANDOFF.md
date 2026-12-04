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

## 2026-12-04: T1 and T2 merged, G5 done
- T1 (PR 1) and T2 (PR 2) are merged. The Cloudflare Pages project exists and is live at
  https://zimplytax.zimpost.com/ (also zimplytax.pages.dev), manifest version f04c296d24,
  practice banner present (checked with curl).
- Owner decision: pilot before any lawyer or tax professional; every rule needs several cited
  primary sources; banner stays (PLAN decision T9).
- Open: UNVERIFIED lines in `docs/tax-rules-2026.md` (101, 137, 150), G1, G2, G3, G4, G6, slices T3 to T10.

## Next: slice T3, FEIE and Form 2555
Start with `/slice` for T3 in `/Users/zim/Claude Code/ZimplyTax` after the UNVERIFIED lines the
slice needs are sourced.
