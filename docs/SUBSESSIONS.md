# Sub-sessions plan

Written 2026-12-04 by the master session. One row per sub-session of the ZimplyTax master. The
slice definitions stay in `docs/PLAN.md`; this file adds the model, branch, files, order and brief
for each sub-session. Status is as of main `bbf1fb7`.

Common rules for every sub-session: never commit to `main`; stage named files only; run
`python3 scripts/check.py` and the `jsc -m` golden tests before the PR; run
`python3 scripts/build-manifest.py` for shipped file changes; no em dashes; no real taxpayer data;
merge own PR with `gh pr merge N --squash --delete-branch` once green and mergeable (never
`--admin`); then refresh `docs/HANDOFF.md` and the status in `docs/PLAN.md`.

| # | title | slice | model and effort | branch | main files touched | done criterion | depends on | can run in parallel with | status |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Interview | T5 | Sonnet, medium | `feat/5-interview` | `site/data/interview.json`, `site/js/screens/interview.js`, `site/js/lib/interview.js`, `result.js`, `review.js` | A fictional user answers everything and sees the optimizer result at 375 and 1440 px | T1 to T4 | none | DONE (PR 8, merge 6e189e6) |
| 2 | W-2 photo | T6 | Sonnet, medium | `feat/6-w2-photo` | `site/js/screens/w2.js`, `js/lib/ocr.js`, `js/lib/w2.js`, `js/vendor/tesseract-7.0.0/` | A fictional sample W-2 fills boxes 1, 2, 4, 6; network log same-origin only | T5 | none | DONE (PR 10, merge 886c692) |
| 3 | Encrypted save, export, import | T8 | Sonnet builds, Opus reviews the crypto, medium | `feat/8-encrypted-save` | `site/js/lib/store.js`, `js/lib/crypto.js`, a save screen, `scripts/test_store.js` | Save, close, restore; a wrong passcode fails safely; the export file imports on a fresh profile | T5 | #5 and #6 (merges stack on `asset-manifest.json`) | DONE (built in the master session; Opus review done, see docs/storage.md) |
| 4 | Sources: second look at thin rules | X1 | Opus, high | `docs/sources-pass-2` | `docs/tax-rules-2026.md`, `docs/PLAN.md` | FBAR Israel relief, MAGI add-back and FEIE overtime pay each carry several cited primary sources or stay UNVERIFIED and unshipped | none | any | READY |
| 5 | Filled forms | T7 | Sonnet, medium | `feat/7-filled-forms` | `site/js/forms/` (field maps, filler), `site/forms/2026/*.pdf`, `js/vendor/pdf-lib`, `scripts/test_forms.js` | PDF field read-back equals the engine for every golden return; combined PDF; mailing instructions; FBAR worksheet | G3 final 2026 PDFs, G2 name, T4, T5 | #3 (stack on manifest) | DONE as draft (PR 13, another session; Form 1116 still the 2025 edition) |
| 6 | Form 1116 2026 edition refresh | X2 | Sonnet, medium | `feat/form-1116-2026` | `site/data/tax-2026.json`, `site/js/tax/ftc.js`, `scripts/test_optimize.js`, `docs/engine.md` | Engine line numbers and the 2025 edition flag match the final 2026 form; golden tests still hand-checked | G3 (final form text) | #5 (same PDFs) | BLOCKED on G3 |
| 7 | Fun and polish | T9 | Sonnet, medium | `feat/9-polish` | `site/css/`, `js/screens/*`, `site/js/lib/ui` helpers, `scripts/verify_*.py` | Celebrations, guide moods, dark mode, accessibility, safe areas, reduced motion, shown at 375 and 1440 px in light and dark | T5, T6 | #3 only if files differ | READY after #3 merges (shared screens) |
| 8 | Accuracy and launch gate | T10 | Opus, high | `feat/10-launch-gate` | `docs/`, `site/index.html`, disclaimer screen | G1 and G2 signed, disclaimer screen shown, practice banner removed | everything above, G1 (Omer Hanegbi or Omri Siri), G2 | none | BLOCKED on G1, G2 |

Owner gates stay with the owner: G1 legal review (Omer Hanegbi or Omri Siri), G2 tax professional
name, G3 final PDFs (the scheduled task `zimplytax-pull-final-irs-forms` pulls them), G4 the
zimplytax.com purchase.

## Briefs

### 1. Interview (T5, done)
Build `site/data/interview.json` and the screens so a fictional user answers every question and
sees the optimizer result, with explain bubbles, progress, back and edit, a day-counter calendar,
a bank account list and a last-state check. Verify at 375 and 1440 px with headless Chrome over
CDP. Start no other sessions; report back to the master.

### 2. W-2 photo (T6, done)
Read a W-2 picture on the device with self-hosted Tesseract.js, loaded only when the user picks
"take a picture", with a confirm screen per box and a manual fallback. The network log shows only
same-origin requests. Start no other sessions; report back to the master.

### 3. Encrypted save, export, import (T8)
Add opt-in saving of the answers: WebCrypto AES-GCM with a PBKDF2-derived key, stored in IndexedDB
`zimplytax` with a schema version and additive migrations, plus an encrypted export file and an
import that works on a fresh profile. "Delete everything" stays one tap away. A wrong passcode
must fail without leaking or corrupting data; typed input is never lost on update. Write
`scripts/test_store.js` for round trip, wrong passcode and migration. Ask the master to have the
crypto reviewed by an Opus pass before the PR merges. Start no other sessions; report back to the
master.

### 4. Sources: second look at thin rules (X1)
For each of FBAR relief for Israel, the MAGI add-back of the foreign earned income exclusion, and
overtime pay under the FEIE, find several primary sources (statute, IRS instructions, notices,
FinCEN) and cite each with a link and the exact section. Read IRS Notice 2025-53. A rule that
still has fewer sources stays UNVERIFIED and is not shipped. Edit `docs/tax-rules-2026.md` only.
Start no other sessions; report back to the master.

### 5. Filled forms (T7)
Using the final 2026 IRS PDFs, build field maps from the real PDFs (never guessed) and fill Forms
1040, Schedules 1, 2, 3, B, 8812 where needed, 2555, 1116 and 8938 with self-hosted pdf-lib, into
one combined PDF, with mailing instructions (address, signatures, June 15 extension) and an FBAR
values worksheet. Draft forms are labelled draft. Prove with a read-back test for every golden
return. Start no other sessions; report back to the master.

### 6. Form 1116 2026 edition refresh (X2)
When the final 2026 Form 1116 and its instructions are in the repo, check every line number and
rule used by `site/js/tax/ftc.js` against them, update the figures in `data/tax-2026.json` with
sources, remove the 2025 edition flag, and keep the golden tests hand-derived. Start no other
sessions; report back to the master.

### 7. Fun and polish (T9)
Add small celebrations, guide character moods, a solid dark mode, accessibility (focus, labels,
contrast, screen reader order), safe-area insets and reduced motion across all screens. Prove at
375 and 1440 px in light and dark with headless Chrome over CDP. Start no other sessions; report
back to the master.

### 8. Accuracy and launch gate (T10)
Run the full golden suite and a fresh sourcing audit, collect the G1 and G2 sign-offs from the
owner, add the disclaimer screen and remove the practice banner only after both are signed. Legal
and tax-review questions go to Omer Hanegbi or Omri Siri and are never answered here. Start no
other sessions; report back to the master.
