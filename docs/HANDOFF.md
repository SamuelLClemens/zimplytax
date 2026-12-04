# Handoff: 2026-12-04

## Shipped
- T9 fun and polish | guide moods (`site/icons/guide-cheer|think|calm.svg`, `site/js/lib/ui.js`), confetti on finishing the questions (review screen), on the result and on the finished forms, `prefers-reduced-motion` removes confetti and loops, dark-mode focus colour, named radio groups, errors focus the field with `aria-invalid`, hidden W-2 file inputs out of the Tab order, calendar months are h2, safe-area insets on banner, footer, update bar and sides, an announce live region, and a **Lock** button on `#/save` (shown only while unlocked; calls `vault.lock()`, autosave stops). Tests: lock cases in `scripts/test_store.js`; `scripts/verify_polish.py` (366 checks: contrast, names, heading order, Tab order and focus ring, moods, celebrations, reduced motion, insets 47/34/44, Lock, same-origin).
- Earlier: T1 to T8 (PRs 1 to 14).

## Verified
- `check.py` all ok; `jsc -m` test_engine, test_feie, test_optimize, test_interview, test_w2, test_store: ALL PASS.
- Headless Chrome: `verify_polish.py`, `verify_interview.py`, `verify_w2.py`, `verify_store.py` all ALL PASS (polish at 1440 and 375, light and dark).

## Not done / known issues
- No manual theme toggle: dark follows the system (saving a preference would need storage, which stays opt-in).
- Not checked with a real screen reader (VoiceOver); the checks are structural (names, order, live regions, focus).
- Form 1116 is the 2025 edition; FBAR and MAGI rules have one source each; overtime under the FEIE is UNVERIFIED.
- `test_w2.js`, `test_interview.js` and the verify scripts are not in the CI workflow yet.

## Open decisions (need the owner)
1. G2 who reviews the golden returns (needed before T7) | recommended: name them now
2. G3 final 2026 IRS PDFs (scheduled task pulls them in Jan and Feb) | recommended: keep
3. G1 sign-off route: the organization rule sends legal questions to Omer Hanegbi or Omri Siri | recommended: keep until the owner says otherwise here

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/SUBSESSIONS.md and docs/HANDOFF.md. Run /slice for slice T10: accuracy and launch gate (needs G1 and G2 sign-offs from the owner).
> Out of scope: new features.
