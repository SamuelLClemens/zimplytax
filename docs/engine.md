# Federal engine (slice T2)

Files: `site/js/tax/federal.js` (the return), `site/js/tax/tax-function.js` (tax on taxable
income). Pure ES modules: no DOM, storage, network or JSON imports. The caller loads
`site/data/tax-2026.json` and passes it in. Rules and sources: `docs/tax-rules-2026.md`.
Tests: `jsc -m scripts/test_engine.js` from the repo root (node also works with the root
`package.json` `{"type":"module"}`).

## API

```js
import { computeReturn, taxOnIncome, checkBrackets } from './tax/federal.js';
const result = computeReturn(input, figures);      // figures = parsed tax-2026.json
taxOnIncome(68900, 'single', figures);              // { tax: 9876, method: 'table', row }
checkBrackets(figures);                             // [] when every bracket base is consistent
```

`computeReturn` throws `TypeError` or `RangeError` for malformed input (unknown status, a
negative amount, a non-integer dependent count) and `Error` for a missing figure. Problems a
person must look at are returned as flags, never thrown.

## Input

All amounts are US dollars. Cents are allowed; each amount is rounded to whole dollars first
(50 cents and up round up). Omitted amounts are 0. A couple's joint line is the rounded total: when the two
exclusions, each rounded, add up to $1 more than the joint pay, `optimize.js` drops that dollar.

| Field | Type | Meaning |
|---|---|---|
| `filingStatus` | `'single' \| 'mfj' \| 'mfs' \| 'hoh' \| 'qss'` | Required |
| `wages` | number | W-2 box 1, all W-2s (both spouses if MFJ) |
| `taxableInterest` | number | Taxable interest (1040 line 2b) |
| `federalWithholding` | number | W-2 box 2 (line 25a) |
| `estimatedTaxPayments` | number | Line 26 |
| `excludedForeignEarnedIncome` | number | Form 2555 line 45 (FEIE plus housing exclusion), both spouses if MFJ. Plain input in T2 |
| `foreignIncomeExclusionForMagi` | number | Form 2555 line 42 less its share of line 44, both spouses if MFJ; added back to MAGI on Form 8960. Defaults to `excludedForeignEarnedIncome` (right only without a housing exclusion; `optimize` always passes it) |
| `spouseStatusKnownUsForNiit` | boolean | MFJ: the spouse answered citizen or green card; no assumption warning |
| `spouseStatusUnclearForNiit` | boolean | MFJ: the spouse may be a nonresident alien; raises NIIT_SPOUSE_STATUS_UNCLEAR when it could change Form 8960 |
| `disallowedDeductionsRelatedToExcludedIncome` | number | FEI Tax Worksheet line 2b |
| `foreignTaxCredit` | number | Schedule 3 line 1 (from Form 1116). Plain input in T2 |
| `qualifyingChildren` | integer | Schedule 8812 line 4 (under 17 with the required SSN) |
| `otherDependents` | integer | Schedule 8812 line 6 |
| `socialSecurityTaxWithheld`, `medicareTaxWithheld` | number | W-2 boxes 4 and 6 (Schedule 8812 line 21) |
| `medicareWages` | number | W-2 box 5; defaults to `wages` (Form 8959 threshold check) |
| `taxpayerAge65`, `taxpayerBlind`, `spouseAge65`, `spouseBlind` | boolean | Additional standard deduction; spouse flags count on MFJ only |
| `canBeClaimedAsDependent` | boolean | Raises DEPENDENT_FILER |
| `spouseItemizes` | boolean | MFS only: standard deduction 0, raises MFS_SPOUSE_ITEMIZES |
| `mainHomeInUSMoreThanHalfYear` | boolean | With no exclusion, raises EIC_NOT_COMPUTED |
| `hasForeignAccount` | boolean | Schedule B Part III trigger |
| `federalPublicBenefitEligible` | boolean | Schedule 3-A line 8: true if the filer or spouse is a US citizen, US national or qualified alien (line 32b = 0); false gives line 32b = Schedule 3-A line 6 |
| `qualifiedTipsOrOvertime` | boolean | Raises SCHEDULE_1A_NOT_COMPUTED |
| `spouseValidSsn` | boolean | MFJ: the spouse 65 or older counts for the senior deduction only when true |

## Output

```js
{
  taxYear, filingStatus,
  lines: { '1a': ..., '37': ... },        // Form 1040, whole dollars
  schedule1: { '8d', '9', '10' },
  feiWorksheet: { '1','2a','2b','2c','3','4','5','6' } | null,   // null when not completed
  schedule8812: { '1'..'14', '27', partIIA: {...} | null, partIIB: {...} | null } | null,
  creditLimitWorksheetA: { '1'..'5' } | null,
  form8960: { '1','8','12'..'17' } | null,                      // attached when MAGI is over the threshold
  schedule3A: { '1a','1b','2','3','4','5','6','8' } | null,      // null when line 32a is 0
  scheduleB: { required, partIRequired, partIIIRequired, '4' },
  flags: [{ code, level: 'review' | 'info', message }],
  needsReview                                                     // true if any review flag
}
```

## Form 1040 line mapping (2026 form)

| Line | Value | Source in the engine |
|---|---|---|
| 1a, 1z | W-2 box 1 | `wages` |
| 2b | Taxable interest | `taxableInterest` |
| 8 | Schedule 1 line 10 | `-excludedForeignEarnedIncome` (Schedule 1 line 8d) |
| 9 | 1z + 2b + 8 | |
| 10 | Adjustments | 0 |
| 11a, 11b | AGI | 9 - 10 |
| 12e | Standard deduction | status amount + 1,650 or 2,050 per age or blind condition |
| 12f, 13a, 13b | Charitable, Schedule 1-A, QBI | 0 (13a flagged when it may apply) |
| 14 | 12e + 12f + 13a + 13b | |
| 15 | Taxable income | max(0, 11b - 14) |
| 16 | Tax | FEI Tax Worksheet line 6 when an exclusion is claimed, else tax on line 15 |
| 17 | Schedule 2 line 3 | 0 |
| 18 | 16 + 17 | |
| 19 | Schedule 8812 line 14 | CTC and ODC, limited by Credit Limit Worksheet A |
| 20 | Schedule 3 line 8 | `foreignTaxCredit` (flag if more than line 18) |
| 21, 22 | 19 + 20; max(0, 18 - 21) | |
| 23 | Schedule 2 line 21 | 0 (Additional Medicare Tax flagged, not computed) |
| 24a, 24b, 24c | 22 + 23; Form 1062 (0); 24a + 24b | |
| 25a, 25d | Withholding | `federalWithholding` |
| 26 | Estimated payments | `estimatedTaxPayments` |
| 27a | EIC | 0 (flagged when it may apply) |
| 28 | Schedule 8812 line 27 | ACTC; 0 when an exclusion is claimed |
| 29, 30, 31 | | 0 |
| 32a | 27a + 28 + 29 + 30 + 31 | |
| 32b | Schedule 3-A line 8 (DRAFT) | 0 for a citizen, national or qualified alien |
| 32c | 32a - 32b | |
| 33 | 25d + 26 + 32c | |
| 34, 35a | Overpaid, refund | max(0, 33 - 24c) |
| 36, 38 | Applied to next year; penalty | 0 |
| 37 | Amount owed | max(0, 24c - 33) |

## Tax method

- Tax on taxable income below 100,000 uses the Tax Table. The table row is found from the
  band widths in the data (5, 10, 25 and 50 dollars). The tax is the bracket tax at the row
  midpoint, rounded. This is an INFERENCE for 2026: the rule matched every row of the
  printed 2025 table that was checked.
- From 100,000 the engine uses the Tax Computation Worksheet. It equals
  `base + rate x (income - over)` from Rev. Proc. 2025-32.
- The FEI Tax Worksheet (2025 instructions) taxes line 15 plus the excluded amount, then
  subtracts the tax on the excluded amount (stacking). Lines 4 and 5 each pick the Tax Table
  or the TCW by their own amount.
- The arithmetic uses integers only: cents times whole-number percents, then rounding half up
  to dollars.

## Flags

Every code also needs a row in `site/js/lib/findings.js` (level, fix question, blank lines). That list is the
only source for warnings on the screens; `scripts/test_findings.js` fails when a code has no row.

| Code | Level | When |
|---|---|---|
| FEI_WORKSHEET_2025_TEXT | info | The FEI Tax Worksheet was completed |
| TAX_TABLE_2026_INFERRED | estimated | A Tax Table amount was used; shown on the result as ESTIMATED (one 2026 source, ZT-P7) |
| HOUSING_CITY_LIMIT_ESTIMATED | estimated | An Israeli city housing limit decided line 29b; shown as ESTIMATED (one source, ZT-P7) |
| CREDIT_LIMIT_WORKSHEET_2025_TEXT | info | Credit Limit Worksheet A was used |
| ACTC_NOT_ALLOWED_WITH_FORM_2555 | info | An exclusion is claimed and part of the credit is lost because no ACTC is allowed |
| FOREIGN_ACCOUNT_NOT_ANSWERED | info | `hasForeignAccount` was not given |
| SCHEDULE_3A_DRAFT | review | Line 32a is more than 0, and Schedule 3-A exists only as a draft |
| SCHEDULE_3A_STATUS_MISSING | review | Line 32a is more than 0 and `federalPublicBenefitEligible` was not given (line 32b left at 0) |
| EIC_NOT_COMPUTED | review | The main home was in the US for more than half the year and no exclusion is claimed |
| SCHEDULE_1A_NOT_COMPUTED | review | The filer has tips, overtime or car loan interest (Schedule 1-A Parts II to IV are not computed; line 13a stays blank) |
| SENIOR_DEDUCTION_MFS | review | Married filing separately and age 65 or older: the senior deduction needs a joint return |
| SENIOR_DEDUCTION_SPOUSE_SSN | info | The spouse is 65 or older but a valid SSN was not confirmed (`spouseValidSsn`), so the spouse part is not claimed |
| ADDITIONAL_MEDICARE_WITHHOLDING_UNKNOWN | review | Form 8959 is needed but `medicareTaxWithheld` (box 6) was not given; line 25c is 0 |
| FORM_8959_2025_EDITION | info | Form 8959 is filled on the 2025 edition (the 2026 edition is not published) |
| NIIT_APPLIES | info | Form 8960 line 17 is above 0; line 23 includes it |
| NIIT_NOT_COMPUTED | review | Other income: no Form 8960 figure (the tax is not in the totals) |
| NIIT_SPOUSE_STATUS_UNCLEAR | review | Joint return, spouse status unclear, interest above 0 and MAGI over 125,000: no Form 8960 figure |
| NIIT_NOT_COMPUTED_SPOUSE | review | Only the spouse has other income: as above |
| NIIT_SPOUSE_ASSUMED_US | review | Joint return, spouse status not answered as US, interest above 0 and MAGI over 125,000: warning beside the total |
| DEPENDENT_FILER | review | The filer can be claimed as a dependent |
| MFS_SPOUSE_ITEMIZES | review | MFS and the spouse itemizes |
| PART_IIB_INPUT_MISSING | review | Schedule 8812 Part II-B is needed but W-2 boxes 4 and 6 were not given |
| FTC_EXCEEDS_TAX | review | `foreignTaxCredit` is more than line 18 |
| INPUT_INVALID | review | The exclusion is more than the wages |
| EXCLUSION_ABOVE_FEIE_MAXIMUM | review | The exclusion is above 132,900 per person (only possible with a housing exclusion) |

## Not in T2

- Form 1116 and the optimizer are slice T4 (below). Form 2555 is now `site/js/tax/feie.js` (below).
- EIC, Schedule 1-A, the dependent standard deduction, itemized deductions and Additional
  Medicare Tax are not computed. Each is flagged instead.
- The engine does not compute dividends, capital gains or the Qualified Dividends and Capital
  Gain Tax Worksheet.

## Form 2555 (slice T3): `site/js/tax/feie.js`

```js
import { computeForm2555 } from './tax/feie.js';
const f = computeForm2555(input, figures);
// f.excludedForeignEarnedIncome (line 45) goes to computeReturn as excludedForeignEarnedIncome
```

Input: `taxHomeForeign`, `test` (`'bfr'`, `'ppt'` or `'none'`), `qualifyingDays` (default 365),
`periodDays` and `fullDaysAbroad` (physical presence test, 330 full days minimum), `wages`
(W-2 box 1), `totalWorkdays`, `foreignWorkdays` (foreign pay = wages times foreign over total
workdays; pay for US days stays taxable), `claimHousing`, `housingExpenses`, `housingLocation`
(`telAviv`, `jerusalemAndWestBank`, `beerSheva`, `other`),
`deductionsRelatedToExcludedIncome`. Output: `qualified`, `lines` (Form 2555 line numbers, whole
dollars; lines 35 and 39 are decimals to three places), `foreignEarnedIncome`, `usSourceWages`,
`excludedForeignEarnedIncome`, `flags`. A failed test returns `qualified: false` and 0.
Line 34 (employer-provided amounts) equals line 27: the engine handles employees whose foreign
earned income is all pay from an employer (sources in `docs/tax-rules-2026.md`).
Not computed: meals and lodging excluded under section 119 (line 25, flagged), the housing
deduction (self-employed only), the housing carryover, the waiver for war or unrest.
Tests: `jsc -m scripts/test_feie.js` (11 hand-derived cases, one chained into the 1040 engine).

## Foreign tax credit and optimizer (slice T4): `ftc.js`, `optimize.js`

`computeForm1116(ret, ctx)` fills Form 1116 (general category, Israel, lines of the 2025 edition,
flagged `FORM_1116_2025_EDITION`): lines 1a to 7 with the pro rata standard deduction (lines 3d
and 3e include income excluded on Form 2555), line 12 removes foreign tax allocable to excluded
income, lines 14 to 24, then 28, 33, 35. `ret` is a `computeReturn` result built with a 0 credit.
`optimize({ ret, feie, israeliTax, ftcCarryover }, figures)` runs three full returns and picks the
largest net refund (total payments minus total tax): B credit only, A exclusion only, C
exclusion plus credit on the rest. Ties go to B, then A, then C. It returns `winner`, `options`
(net, tax, credit, carryover, whether the additional child tax credit is allowed, the Form 2555 and
1116 lines), and plain-words `explanation`. A failed Form 2555 test leaves only B.
Assumptions: Israeli tax is entered in US dollars and is all on the foreign wages; interest is
US-source; no itemized deductions; passive income and other categories are not computed.
Tests: `jsc -m scripts/test_optimize.js` (7 hand-derived cases where each method wins).

## Interview (slice T5): `data/interview.json`, `js/lib/interview.js`

`interview.json` is the question graph: `questions` in order, each with `id`, `type` (`choice`,
`yesno`, `money`, `count`, `calendar`, `accounts`, `info`), `title`, `explain`, `example`, and an
optional `showIf` (a list of `{ q, op, value }`, all must hold; ops `is`, `isNot`, `in`, `gt`, `yes`,
`no`). `interview.js` is pure: `visibleQuestions`, `firstUnanswered`, `validate`, and
`toOptimizerInput(answers)`, which builds the `optimize()` input. Answers live in memory only
(`lib/answers.js`); saving is T8. Mapping notes: days abroad = 365 minus the days tapped on the
calendar (any part of a day in the US counts as a US day), `foreignWorkdays` = total workdays minus
US workdays, `mainHomeInUSMoreThanHalfYear` = more than 182 US days, `federalPublicBenefitEligible`
is true (version 1 users are citizens or green card holders). Routes: `#/interview/<id>` (add
`?edit=1` to come back through the review), `#/review`, `#/result`.
Tests: `jsc -m scripts/test_interview.js`. Screen proof: `python3 -I scripts/verify_interview.py site OUT`.

## Filled forms (slice T7): `js/forms/`, `data/form-maps.json`

`select.js` decides which forms a chosen option needs (1040 always; Schedule 1 with an exclusion; Schedule 3 with a
credit; Schedule B when required; 1116, 2555, 8812 when the engine produced them). `fill.js` fills the official PDFs
in `site/forms/2026/` with pdf-lib (loaded only on the forms screen), saves each fillable form, then flattens copies into
one combined PDF stamped "practice copy". `form-maps.json` maps engine line numbers to field names, built from the
real files (`scripts/dump_pdf_fields.py` lists fields with the printed row text; `scripts/check_form_maps.py` checks
every mapped field sits on the claimed line). Not filled: name, SSN, address, dependents, 2555 Parts I to V, 1116 header,
Schedule B payer list (the person writes them; the screen says so). Form 1116 is the 2025 edition.
Proof: `python3 -I scripts/verify_forms.py . OUT` reads every field back from the saved PDFs for 14 golden returns and
18 option fillings (2,242 field comparisons) and checks that no non-zero engine line lacks a field.

## Chosen 12 months in a row (slice ZT-12M): `js/tax/period.js`, `feie.js`, `interview.js`
Owner decision 2026-12-08 (not reviewed by a lawyer): the person may pick the 12 months for the physical presence test. Rules and sources: `docs/tax-rules-2026.md`, "The 12 months in a row". The default is the calendar year 2026 and gives exactly the old input and result.

- `js/tax/period.js` (pure): `periodEnd`, `periodDayCount` (365 or 366), `daysInYearWithin`, `inPeriod`, `checkPeriod(start, 2026, today)`. A first day must be a real date, the period must include a day of 2026, and with `today` it must already be over.
- Questions (all new, answers additive; an old save without them loads and gives the same result): `periodChoice` (optional, default `calendar`, shown when the days test is the proof: `showIf` op `pptTest`), then for `custom`: `periodStart` (a date; 2026-01-01 is refused, pick the year instead), `periodOutsideUsDays` (US days in the part of the period outside 2026, a count with no dates), `foreignWorkdaysInPeriod` (replaces `usWorkdays`, op `notCustomPeriod`). `optional: true` means the question never holds the interview open.
- `toOptimizerInput` with `custom`: `feie.periodDays` = 365 or 366, `feie.periodStart`, `feie.qualifyingDays` = days of the period inside 2026 (sets line 38, line 39 and the housing days), `feie.fullDaysAbroad` = period days minus US days in the period (calendar days inside it) minus travel days lost minus `periodOutsideUsDays`, `feie.foreignWorkdays` = `foreignWorkdaysInPeriod`. A `custom` choice with a missing or bad first day throws; it never falls back silently.
- `computeForm2555`: for `ppt`, `qualifyingDays` above `periodDays` is `PPT_PERIOD_INVALID`; a given `periodStart` raises the info flag `PPT_PERIOD_CHOSEN`.
- Form 2555 text: line 16 shows the chosen dates, line 18 lists only the trips inside the period and inside 2026; days outside 2026 have no dates, so the forms screen asks the person to add them.
- Limits: `travelDaysLost` counts every such day, also one outside the period (the safe side). The bona fide residence path is unchanged.
- Tests: `scripts/test_period.js` (CI), proof on screen `scripts/verify_period.py` (375 and 1440 px).

## Form 6251 (alternative minimum tax)
`form6251` in `site/js/tax/federal.js` returns lines 1a to 11 or null with an `AMT_*` flag. Line 11 goes to Schedule 2 lines 2 and 3 and Form 1040 line 17, before the credit limit worksheet and before the method is chosen. Line 8 repeats `computeForm1116` with line 4 as taxable income, no deductions and line 7 as the tax; `optimize.js` passes its inputs as `amtForeignTax`.
- Lines 2g and 2i are not asked: every return (with or without pay) raises `AMT_OPTIONS_NOT_ASKED`, shown beside the total. Among equal totals, one that lacks the Form 6251 figure is not recommended.
