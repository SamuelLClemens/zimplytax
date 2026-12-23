# ZT-SCOPE spec: one findings list, a calm stop, one check before printing (2026-12-23)

## Owner decisions (2026-12-23)
- Income the app cannot calculate does not block printing. It warns, and the warning is printed.
- No finding blocks printing, also not one of level stop. The level carries one switch so this can change in one line.
- Pages printed with practice data get no "Practice" mark.

## Design
- `site/js/lib/findings.js` (pure) holds one row per flag code: level, fix question, lines left blank.
  It is the only source for warnings. Engine files stay unchanged, so tax figures cannot move.
- Levels: `stop` (not covered), `look` (check it), `note`. `LEVELS[level].blocksPrint` is the switch.
- `stop` covers income not computed (both people), dependent filer, married separately with itemizing, the earned income credit, Schedule 1-A and the Schedule 3-A draft. The last-state sentence is `look`: it asks the person to check a website.
- Findings are computed at render time and never stored.
- Readers: result screen, check screen (`#/review`), forms screen, and their printed pages.
- The check screen shows, in order: missing answers, stop, look, estimated, blank items, answers.

## Edge cases
| Case | Expected |
|---|---|
| No findings | A plain line says there are no warnings and asks the person to check each line. No praise, no approval wording |
| Twenty findings | All listed, none cut off, each with its own link |
| A finding disappears when an answer changes | Gone on the next render; nothing stored |
| Practice data | Same findings, no extra mark |
| Older answers and backups | Missing questions are listed first; no crash; no answer deleted |
| Joint return, one person or both | Spouse findings say "For your spouse" and open the `sp_` question |
| Offline in the middle | A plain sentence and "Try again"; typed answers stay |
| Hebrew right to left | Printed page is whole at 375 and 1440 px |
| Printing from the browser menu | Same page content as on screen, warnings included |
| Question hidden by another answer | No link to it |

## Not covered
- The downloaded IRS PDF files carry no warning; the warnings are on the app pages and their printout.
- Computing other income, new forms, the start page, ZT-TRACE, ZT-CASES.

## Note
- The work order names "Owner's choices" in `docs/DESIGN.md`; no such section exists (searched `docs/`).
