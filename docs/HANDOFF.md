# Handoff: 2026-12-17 (master 5, second audit)

## Shipped
- ZT-KEEP, ZT-HONEST, ZT-FIT and ZT-JOY are live (PRs 106 to 109). Second audit: `docs/AUDIT-2026-12-17-b.md`, 6.4 of 10 (was 5.9), fun 7, psychology 6.

## Verified
- Fresh walks at 375 and 1440 px, English and Hebrew, 200% text, 320 px, a part-year person, and a keyboard-only run to finished forms.
- UNKNOWN: a real phone, real people, a native Hebrew reader, axe-core, VoiceOver. Speed figures are noisy (ZT-SPEED-MEASURE stays open).

## Not done / known issues
- Confetti falls on an amount to pay; the "?" does not fit its circle at 200% text; the forms page jumps (shift 0.109). All three: ZT-CALM.
- The form-map checks need `/usr/bin/python3` on this Mac (it has pypdf); the default `python3` does not.
- Owner items: OWNER DESK, section "ZimplyTax, 2026-12-17" (ZT17-1 to ZT17-8), plus DNS record (`docs/old-address.md`), Hebrew reader, E2 header, HSTS.
- Branches `feat/zt-hebrew-live`, `feat/15-plan-decisions`, `feat/p3-real-404` hold nothing unshipped except three `og:image` lines (in the backlog). Delete only after the owner's yes.

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/HANDOFF.md and the ZT-START entry in docs/PLAN.md. Build ZT-START: when a start file is lost, the person sees plain words and a "Try again" button.
> Done when: a CI proof blocks the start script and `en.json` in turn and sees the message and the button at 375 px, in both languages, with no CSP change. Out of scope: filing advice and refund wording, G1, G2, DNS.
