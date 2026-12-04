# Handoff: 2026-12-04

## Shipped
- G5 Cloudflare Pages live at https://zimplytax.zimpost.com/ and zimplytax.pages.dev | owner steps | manifest f04c296d24 (curl 200, practice banner present)
- Docs refresh and decision T9 (pilot before any lawyer or tax pro) | PR 3
- Three UNVERIFIED rules sourced (CTC SSN, Israel FBAR relief 2023 only, OBBBA MAGI adds back FEIE) | PR 4
- T3 Form 2555 module `site/js/tax/feie.js` | PR 5
- T4 Form 1116 and optimizer `site/js/tax/ftc.js`, `optimize.js` | PR 6 (merge 76868aa)

## Verified
- `jsc -m` test_engine, test_feie (11 cases), test_optimize (7 cases): ALL PASS, expected values hand-derived first.
- `python3 scripts/check.py` all ok; CI guards green on PRs 3 to 6 (merged on green with the owner's go).
- T3 and T4 are engine-only: no screen, so no 375 px check yet.

## Not done / known issues
- Form 1116 uses the 2025 edition (2026 not published); flagged FORM_1116_2025_EDITION.
- Still UNVERIFIED: overtime pay already excluded under the FEIE; Israeli FBAR relief beyond 2023; IRS Notice 2025-53 not read.
- Optimizer assumes Israeli tax in USD all on foreign wages, US-source interest, standard deduction only.
- Cloudflare Pages preview check stays "pending" on PRs; not a required check.
- Only 1 source for FBAR and MAGI items (owner wants several): add more when a second source is found.

## Open decisions (need the owner)
1. G2 tax professional name (before T7) | recommended: pick before T6 ends
2. G3 final 2026 IRS PDFs (scheduled task pulls them Mondays in Jan and Feb) | recommended: keep
3. G4 buy zimplytax.com | recommended: later

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md and docs/HANDOFF.md. Run /slice for slice T5: interview.
> Standing rule from the owner: merge each PR yourself with `gh pr merge N --squash --delete-branch` once guards are green; no --admin; then start the next slice.
> Done when: `data/interview.json` graph with showIf, explain bubbles, progress, back and edit, day-counter calendar, bank account list and last-state check; a fictional user answers everything and sees the optimizer result at 375 and 1440 px (headless Chrome over CDP).
> Out of scope: W-2 photo (T6), PDFs (T7), saving (T8).
