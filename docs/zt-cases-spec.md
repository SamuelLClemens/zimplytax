# ZT-CASES: ten people from their answers to the printed form

## Aim
The golden returns start at the engine input. This slice starts at the answers a person gives, so an error
between a question and the calculation shows up. All people are invented. No professional has checked them.

## Chain under test
Stored answers -> `toOptimizerInput` -> `optimize` -> `selectForms` (form lines) and `listFindings` (warnings).

## Independence rule
1. A helper gets only the facts of the ten people (plain words) and the public IRS forms and instructions.
2. Its figures are committed before the app is run on any of the ten.
3. A difference is settled from the IRS text. An expected figure never changes to make a test pass.
4. If the engine or a question is wrong for real people, the slice stops and the case is reported.

## Comparison rule (fixed before comparing)
Lines compare exactly. No tolerance. Each difference is listed with its cause.

## Edge cases
| Case | How this slice treats it |
|---|---|
| Cents and rounding | Person 4 has cents on W-2 boxes. Line values compare exactly. |
| A question hidden by an earlier answer | The test fails when a fixture stores an answer to a hidden question or misses a visible one. |
| Zero against blank | A money page left at its usual 0 stores the number 0. The expected lines record a 0 line and an absent line differently. |
| Spouse answers (prefix `sp_`) | Persons 2 and 8 cover a spouse with and without a W-2. |
| A year with 366 days | Not possible: no 12-month period that overlaps 2026 contains 29 February. No fixture invents one. |
| Two choices with the same tax | With no Israeli tax, "exclusion" and "both" give the same figure. Person 1 records which the app picks. |
| Answers saved by an older version | A missing required answer keeps the interview open at that question. The test checks this once. |

## Person 7 and the date
A period that starts 2026-03-01 ends 2027-02-28. The app accepts it only after that day. The test passes a
fixed date (2027-04-01) to `validate`; the browser proof sets the page clock the same way.

## Not included
Engine changes, new forms, new app text, the start page, contact with a reviewer.

## Two family cases (2026-12-28)
Owner order of 2026-12-25: a test of W-2 pay from a US employer while living in Israel. A second helper worked
from the IRS forms and `tax-2026.json` only. Its figures were committed (`af075d2`) before the app ran on them.

| Person | Facts | Best way, both calculations |
|---|---|---|
| p11 | Couple, 95,000 and 48,000, all work in Israel, three children, Israeli tax 25,500 | Credit only: tax 0, 5,100 paid out |
| p12 | Single, 140,000, 36 of 240 workdays in the US, interest 600, Israeli tax 24,000 | Exclusion: tax 1,320, 4,680 back |

- Differences: one. The helper gave no Form 2555 line 19 for p12. The person who typed the fixture entered all pay (140,000).
  The form asks on lines 19 to 23 only for pay "for services you performed in a foreign country": 119,000, as the app has it
  and as the helper's own "foreign earned income". The fixture was corrected.
- Not from the helper: the foreign account of p12 (so Schedule B Part III applies, as for p11).
- p11 needs Form 6251 on paper although it adds 0, because its line 7 is more than line 10. The app adds it.
- Open for a professional: Form 1116 line 12 when only one of a couple excludes (tax is the same either way; the carryover is not).
