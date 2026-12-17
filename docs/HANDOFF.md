# Handoff: 2026-12-17 (master 5, slice ZT-AUDIT-1217)

## Shipped
- Audit of design, UX and code: `docs/AUDIT-2026-12-17.md`, 5.9 of 10 (design 6.2, UX 4.8, code 6.6). Screenshots and the four drivers are in `docs/audit-shots/2026-12-17/`. No app code changed.
- Three slices with done criteria at the end of `docs/PLAN.md`: ZT-KEEP, ZT-HONEST, ZT-FIT.

## Verified
- See the score sheet. UNKNOWN: axe-core, VoiceOver, a real phone, a keyboard-only run to finished forms.

## Not done / known issues
- A reload in the middle of the questions loses every answer without a message (ZT-KEEP fixes it).
- GitHub Actions: the uptime run of 2026-12-17 00:01 UTC did not start ("an Actions budget is preventing further use"). Without a green check nothing merges.
- Owner items: OWNER DESK, section "ZimplyTax, 2026-12-17", plus DNS record (`docs/old-address.md`), Hebrew reader, E2 header, HSTS.
- Branches `feat/zt-hebrew-live`, `feat/15-plan-decisions`, `feat/p3-real-404` hold nothing unshipped except three `og:image` lines (in the backlog). Delete only after the owner's yes.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/HANDOFF.md and the section "ZT-KEEP" at the end of docs/PLAN.md. Build ZT-KEEP only.
> Done when: the criteria in that section are proven at 375 px and the PR is merged with CI green. Out of scope: an automatic draft without a passcode, G1, G2, CSP, DNS.
