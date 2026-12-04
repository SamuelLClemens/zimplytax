# Handoff: 2026-12-04

## Shipped
- T8 encrypted save, export, import | `site/js/lib/crypto.js`, `vault.js`, `idb.js`, `saved.js`, `site/js/screens/save.js` (route `#/save`), `docs/storage.md`, tests `scripts/test_store.js`, `scripts/verify_store.py`. Built in the master session because the sub-session could not start (folder not trusted in the app).
- Earlier: T1 to T6 (PRs 1 to 11), sub-sessions plan `docs/SUBSESSIONS.md` (PR 12), T7 filled forms (PR 13, built by another session; not re-reviewed here).

## Verified
- `check.py` all ok; `jsc -m` test_engine, test_feie, test_optimize, test_interview, test_w2, test_store: ALL PASS (test_store runs only the pure cases under jsc; CI runs all with node).
- `python3 -I scripts/verify_store.py . OUT` in headless Chrome at 1440 and 375: ALL PASS (test_store.js 67+ cases in Chrome, save, autosave nonce, close and restore, wrong passcode, backup, import on a fresh profile, delete, no sideways scroll, taps 44 px or more, same-origin net log).
- Independent Opus review of the crypto: no cryptographic defect. Fixed from it: delete in one tab now locks the other tabs (BroadcastChannel), opening a backup locks autosave, a locked save cannot be replaced from the save panel, writes are serialised, an unreadable store is an error not "empty", delete waits for a write in flight.

## Not done / known issues
- Not covered: a real second browser tab (the other-tab delete is tested by a message from the same page); passcode fields are not cleared after unlock (the screen is replaced); there is no Lock button.
- Form 1116 is the 2025 edition; FBAR and MAGI rules have one source each; overtime under the FEIE is UNVERIFIED.
- `test_w2.js` and `test_interview.js` are not in the CI workflow yet.

## Open decisions (need the owner)
1. G2 who reviews the golden returns (needed before T7) | recommended: name them now
2. G3 final 2026 IRS PDFs (scheduled task pulls them in Jan and Feb) | recommended: keep
3. G1 sign-off route: the organization rule sends legal questions to Omer Hanegbi or Omri Siri | recommended: keep until the owner says otherwise here

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md, docs/SUBSESSIONS.md and docs/HANDOFF.md. Run /slice for slice T9: fun and polish (celebrations, guide moods, dark mode, accessibility, safe areas, reduced motion), proved at 375 and 1440 px in light and dark.
> Out of scope: PDFs (T7, needs G3), launch gate (T10).
