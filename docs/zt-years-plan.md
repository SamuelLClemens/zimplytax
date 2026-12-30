# ZT-YEARS: file 2025 and 2026, and keep past returns

Goal (owner, 2026-12-30, relayed): both years can be filed; a secure place for previous returns; finish sooner if
possible. Figures for 2025: `docs/tax-rules-2025.md`. Status: plan only, reviewed once on 2026-12-30 (below), nothing built.

## What ties the app to 2026 today
- One figures file, fetched by name (`js/lib/answers.js`); form maps and PDFs are the 2026 set.
- Year constants in `js/lib/interview.js` and `js/screens/interview.js`; "2026" written into 72 lines of each
  language file.
- Engine rules written for 2026 (`js/tax/`), including an inferred Tax Table flag.
- A save holds `{ schema: 1, savedAt, answers }` with no year.

## Rules for saved data
The 2026 record (`answers`) is not renamed, moved or rewritten by any of these slices.
- Proposal: a 2025 save is a **second record** in the same database. A tab still running an older release never opens
  it. "Delete everything" still removes the database. Y3 writes a design first, and it must settle:
  1. Autosave: bind year, record name and answers together; flush and cancel the timer before a year switch.
  2. Passcode change and key upgrade: today they re-encrypt `answers` only. Choose a shared data key or a passcode
     per record, so no record is left behind, also when an older tab changes the passcode.
  3. Backups: `migrate` keeps `schema`, `savedAt` and `answers` only, so an old release would drop 2025 without a word.
     Give the backup file its own version that old releases refuse. Records stay at schema 1 (raising `SCHEMA` without
     a `MIGRATIONS` step rejects every existing save).
  4. `hasSaved` looks at `answers` only. Specify what a device with only a 2025 record shows, or require 2026 first.
- This differs from `docs/prior-year-design.md` (one record, `prior[]`), which needs the envelope guard first. Cost
  of the change: the record name shows outside the ciphertext that a second year exists.
- The backup file must carry both years, and an old backup file must still open.

## Slices, in order
| Slice | Content | Done when |
|---|---|---|
| Y1 | 2025 figures and this plan (documents) | reviewed by a fresh helper, faults recorded |
| Y2a | Source every figure still NOT READ (with the Tax Table and the AMT phase-out rate) and get the final 2025 form layouts | each figure AGREE or ESTIMATED with reasons; line numbers read from the final PDFs |
| Y2 | `data/tax-2025.json`; engine takes the year's figures and rules; year constants (`lib/interview.js`, `screens/interview.js`, `answers.js`, flags) | every 2026 result identical; 2025 golden returns hand-checked |
| Y3 | Saved data: design (rules 1 to 4), then the 2025 record and backup file | upgrade proof from the live release; old tab cannot damage either year |
| Y4 | Year choice on the start page; wording per year | both languages, 375 and 1440 px |
| Y5 | 2025 IRS PDFs and field maps | maps built from the real final PDFs, form map check passes |
| Y6 | Late-filing words for 2025 | sourced; no penalty figure |
| Y7 | Past returns storage | written design, then independent security review, then code |

- Rules that exist only for 2026 (for example Schedule 3-A, still DRAFT) are switched by year in Y2, so 2025 does not
  inherit them.
- Y2 to Y6 ship hidden behind **one** release switch that blocks the 2025 route and the import of a 2025 backup. A
  named test hook turns it on in proofs. The switch opens only after Y5, so nobody starts a return that cannot print.

## Review 2026-12-30
A fresh helper read this plan and returned ten faults. The saved-data ones (1 to 4) were confirmed in `vault.js`; all
ten are answered above: saved data 1 to 4; 2026-only rules; NOT READ figures and form layouts (Y2a); AMT rate
(Y2a, UNKNOWN until sourced); year constants (Y2); the hidden gate.

## Needs a yes before it starts
- Downloading the 2025 IRS PDFs from irs.gov (Y2a and Y5).
- The practice banner stays. Gates G1 and G2 are unchanged.
- Order against the older decision O3 ("2025 after 2026 is finished"): the 2026-12-30 goal reads as replacing it.
  That reading is the manager's, not the owner's words.
