# Proof for ZT-A2 (Hebrew strings and right to left), 2026-12-10

Machine: Chrome headless, started only when the 1 minute load was under 20 (19.54 at the start of the run used here).
Release id of the built site: see `site/asset-manifest.json`.

## Measured
- `scripts/verify_i18n.py site OUT --shots`: **640 of 640 checks pass**, 312 screens recorded (English and Hebrew, 375 and 1440 px,
  welcome, privacy, disclaimer, not found, all 62 question screens, W-2 start, save, failure screen, review and result for a single
  filer, a couple and a filer who owes, forms for the couple and the filer who owes, filled calendar). Each screen: no sideways scroll
  (`scrollWidth <= width`), no element outside the window, and Hebrew pages carry `dir="rtl"`.
  The first run found one overflow (Hebrew review rows at 375 px, couple); fixed with `minmax(0, max-content)` and rerun.
- English unchanged: the same proof on `origin/main` (247fd2d) and on this branch, compared word for word (page text, `aria-label`,
  `alt`, `title`, page title; release id ignored): **156 records, 0 differ**.
- `scripts/verify_shell.py site OUT`: 93 of 93 pass. `scripts/verify_interview.py site OUT`: ALL PASS (59 requests, all same origin).
- `scripts/check.py`: all checks ok, including the two new ones, `strings` and `i18n-parity` (685 keys in both files).
  The `strings` guard on `origin/main` finds 353 literals; on this branch 0.
- `jsc -m` tests (interview, period, keep, passhint, failure, forms, optimize, sources, engine, feie, w2, form8938, f2555_text,
  store, sw_install): all pass. Tests that check words read `en.json` through `setStrings`.
- Not run here: `verify_polish.py`, `verify_forms.py`, `verify_w2.py`, `verify_spouse.py`, `verify_errors.py`, `verify_estimated.py`,
  `verify_period.py`, `verify_store.py` (CI runs them; GitHub Actions was stopped by an account billing state on 2026-12-10).

## Screenshots
`docs/proof-zt-a2/<lang>-<width>-<screen>.jpg` (88 files): `en` and `he`, 375 and 1440, nine screens plus nine question screens
and the failure, save, W-2 and result screens. Hebrew is a machine draft (`docs/hebrew.md`).
