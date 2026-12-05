# Handoff: 2026-12-05 (ZT1 CSP header, ZT2 ready rows)

## Shipped
- T17b, whole content policy moved from the meta tag into the `_headers` response header | PR 48 | c75ccf3. Proof before the move, with the exact header and no meta tag (`scripts/headers_server.py` applies `_headers` locally): `verify_w2.py` ALL PASS (65 checks, reader worker, wasm and language data from this site, 69 requests same-origin), `verify_interview.py` ALL PASS (69 checks, offline run, combined PDF, 54 requests same-origin), 10 of 10 `test_*.js` ALL PASS, `check.py` 7 of 7. Live after deploy (manifest `cea29073c1`): header present, 0 meta tags, the fictional sample W-2 read on the live site, box 1 = 120000. The meta tag stays removed: nothing was blocked.
- X1, second look at thin rules | PR 49 | docs only. FBAR relief and overtime under the FEIE stay UNVERIFIED and unshipped (reasons in `docs/tax-rules-2026.md`). MAGI add-back was already SOURCED (three statute sections).
- T8 (PR 14) and T9 (PR 15) were already merged. Regression re-run on main today: `verify_store.py` ALL PASS (60 checks), `verify_polish.py` 406 of 406 (375 and 1440 px, light and dark). It first showed 20 failures because the proof's invented person lacked the newer `travelDaysLost` answer; fixed in the proof script.

## Found live, owner step
- The live page asks for `static.cloudflareinsights.com/beacon.min.js` (Cloudflare Web Analytics, injected by Pages). The CSP blocks it, so no data leaves, but it is a console error and conflicts with the "no analytics" promise. Owner step: Cloudflare dashboard, Pages project zimplytax, Settings, Web Analytics, turn it off.

## Not done / known issues
- Audit backlog F, D rest, O, J, K, L, M, N, P (now fixed: stale seed), Q, R, G, E3, E5 in `docs/PLAN.md`.
- `verify_store.py`, `verify_polish.py`, `verify_shell.py` still use plain `http.server` (no `_headers`); only `verify_w2.py` and `verify_interview.py` apply the header CSP. None of the browser proofs runs in CI.
- Blocked: G1, G2, G3 (Form 1116 2026 edition), T10 launch gate. Practice banner stays.

## Open decisions (need the owner)
See the table in the final report of this session: G1 (Omer Hanegbi or Omri Siri), G2 reviewer, Cloudflare Web Analytics off, E4 passcode rule, F5/F7/F8, Form 8938 PDF.

## Next session prompt
> Model: Sonnet. Effort: low.
> Read CLAUDE.md, docs/HANDOFF.md and the "Audit 2026-12-04 backlog" of docs/PLAN.md. Take backlog finding F (honest error screen), then J and K. Done when: PR merged on green and checked at 375 and 1440 px. Out of scope: G1, G2, CSP changes, any rule without a source.
