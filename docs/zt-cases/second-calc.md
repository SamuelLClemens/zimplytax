# Independent second calculation: tax year 2026 (filed 2027)

Computed by hand (script arithmetic in tools/calc.py) from facts.md and IRS documents only. No tax website calculator used.

## Conventions

- Rounding: whole dollars (under 50 cents dropped, 50 to 99 cents up); amounts with cents are added first and only the total is rounded (2025 Form 1040 instructions, "Rounding Off to Whole Dollars", https://www.irs.gov/pub/irs-pdf/i1040gi.pdf). Ratios: Form 1116 lines 3f and 19 to four places; Form 2555 lines 35 and 39 to three places ("at least three").
- Tax: taxable income below $100,000 uses the 2026 Tax Table (Publication 1040 (2026)): the row "at least / but less than" (50 wide), filing status column. The script reproduces the table as the bracket tax at the row midpoint; the HOH values used were also read in the table itself. $100,000 or more uses the 2026 Tax Computation Worksheet (https://www.irs.gov/pub/irs-pdf/i1040tt.pdf).
- With Form 2555: line 16 = Foreign Earned Income Tax Worksheet, tax(line 15 + excluded amount) minus tax(excluded amount); the Table or Worksheet test applies to each amount separately (https://www.irs.gov/pub/irs-pdf/i1040gi.pdf).
- "Line 24" means 2026 Form 1040 line 24a (24b is zero, so 24c equals 24a). The senior deduction is on line 13a (Schedule 1-A); 13b is the QBI deduction.
- Schedule 1 line 8d is shown as a positive number (the form prints it in parentheses); Form 1040 line 8 is its negative.
- "Net" below = line 24 minus line 28 (tax net of refundable credits). No EIC applies to anyone: the EIC requires a main home in the United States for more than half the year, and Form 2555 filers and this MFS filer are excluded anyway (https://www.irs.gov/pub/irs-pdf/i1040gi.pdf).
- AMT: line 11 is zero in every winning return (https://www.irs.gov/pub/irs-pdf/f6251.pdf). For P1 to P8, AMTI is below the 2026 exemption ($90,100 single and HOH, $140,200 MFJ, $70,100 MFS), so Form 6251 line 6 is zero and the form is not attached. P9 differs (see P9 notes). The line 38 estimated tax penalty is NOT computed.
- Forms: 2026 final versions for 1040, Schedules 1, 1-A, 2, 3, B, 8812, SE, Forms 1116, 2555, 6251, 8959, 8960, instructions for 2555 and Schedule B, and Publication 1040. Schedule 3-A is a 2026 DRAFT (dated 6/24/26). Instructions used from 2025 (2026 versions unpublished as of 2026-12-24 at the URLs fetched): Form 1040, Form 1116, Schedule 8812, Form 8960, Form 6251, Publication 54 (12-2025).

## Schedule B (all of P1 to P9)

- Part III is required for every person abroad because each has a foreign account, at any balance: line 7a question 1 "Yes"; line 8 (foreign trust) "No". Source: https://www.irs.gov/pub/irs-pdf/f1040sb.pdf and https://www.irs.gov/pub/irs-pdf/i1040sb.pdf
- FBAR question (over $10,000 aggregate): "No" for everyone at $8,000 or $9,000 (P2 joint); "Yes" for P5 ($25,000), with line 7b "Israel".
- Part I is required only for P5 ($22,000) and P8 ($30,000), whose taxable interest exceeds $1,500.

## P1: Single, Israel all year

### Alternatives

| Alternative | Line 24 | Line 28 | Net (24 - 28) | Refund (34) | Owed (37) |
|---|---|---|---|---|---|
| (a) FTC only (no foreign tax, so no credit) | 24,734 | 0 | 24,734 | 0 | 18,734 |
| (b) FEIE only | 240 | 0 | 240 | 5,760 | 0 |
| (c) FEIE + FTC (nothing to credit; identical to b) | 240 | 0 | 240 | 5,760 | 0 |

Winner: **FEIE (bona fide residence)**.

### Form 1040 and Schedule 1

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 1a | 150,000 | W-2 box 1 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 2b | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| Sch 1 8d | 132,900 | Form 2555 line 45 | https://www.irs.gov/pub/irs-pdf/f1040s1.pdf |
| 8 | -132,900 | minus Sch 1 line 8d | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 9 | 17,100 | 150,000 + 0 - 132,900 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 11 (11a/11b) | 17,100 | no adjustments | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 12e | 16,100 | standard deduction | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf |
| 13a | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf |
| 13b | 0 | no QBI | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 14 | 16,100 | 16,100 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 15 | 1,000 | 17,100 - 16,100, not below zero | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 16 | 240 | FEI worksheet: line 3 = 1,000 + 132,900 = 133,900; line 4: Tax Computation Worksheet: 133,900 x 0.24 - 7,402 = 24734.00, rounded 24,734; line 5 on 132,900: Tax Computation Worksheet: 132,900 x 0.24 - 7,402 = 24494.00, rounded 24,494; 24,734 - 24,494 | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf |
| 19 | 0 | no children | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 20 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s3.pdf |
| 22 | 240 | 240 - 0 - 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 23 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s2.pdf |
| 24 (24a) | 240 | 240 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25a | 6,000 | W-2 box 2 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25c | 0 | no Additional Medicare withholding | https://www.irs.gov/pub/irs-pdf/f8959.pdf |
| 25d | 6,000 | 6,000 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 28 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 33 | 6,000 | 6,000 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 34 | 5,760 | 6,000 - 240 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 37 | 0 | nothing owed | https://www.irs.gov/pub/irs-pdf/f1040.pdf |

### Form 2555 

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 19 | 150,000 | wages for work performed abroad | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 27 | 150,000 | total foreign earned income (equals line 19) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 28 | blank | no housing claimed | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 29b | blank | no housing claimed | https://www.irs.gov/pub/irs-drop/n-26-25.pdf |
| 36 | blank | no housing claimed | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 37 | 132,900 | 2026 maximum exclusion | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 38 | 365 | full year | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 39 | 1.000 | full year | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 40 | 132,900 | 132,900 x 1.000 | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 42 | 132,900 | smaller of line 40 (132,900) and line 41 (150,000) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 43 | 132,900 | line 36 (0) + line 42 (132,900) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 45 | 132,900 | line 43 - line 44 (0) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |

Form 8959: not required (wages are below the threshold).


### Notes

- With zero Israeli tax the credit alone gives nothing, so the exclusion wins.

## P2: MFJ, two children

### Alternatives

| Alternative | Line 24 | Line 28 | Net (24 - 28) | Refund (34) | Owed (37) |
|---|---|---|---|---|---|
| (a) FTC only (no foreign tax) | 31,868 | 0 | 31,868 | 0 | 24,868 |
| (b) FEIE, both spouses | 0 | 0 | 0 | 7,000 | 0 |
| (b) FEIE, you only | 13,206 | 0 | 13,206 | 0 | 6,206 |
| (b) FEIE, spouse only | 23,361 | 0 | 23,361 | 0 | 16,361 |
| (c) FEIE + FTC (nothing to credit; identical to b) | 0 | 0 | 0 | 7,000 | 0 |

Winner: **FEIE for both spouses (two Forms 2555)**.

### Form 1040 and Schedule 1

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 1a | 245,000 | W-2 box 1 (both W-2s) | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 2b | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| Sch 1 8d | 207,900 | Form 2555 line 45 (both spouses) | https://www.irs.gov/pub/irs-pdf/f1040s1.pdf |
| 8 | -207,900 | minus Sch 1 line 8d | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 9 | 37,100 | 245,000 + 0 - 207,900 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 11 (11a/11b) | 37,100 | no adjustments | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 12e | 32,200 | standard deduction | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf |
| 13a | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf |
| 13b | 0 | no QBI | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 14 | 32,200 | 32,200 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 15 | 4,900 | 37,100 - 32,200, not below zero | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 16 | 1,106 | FEI worksheet: line 3 = 4,900 + 207,900 = 212,800; line 4: Tax Computation Worksheet: 212,800 x 0.24 - 14,804 = 36268.00, rounded 36,268; line 5 on 207,900: Tax Computation Worksheet: 207,900 x 0.22 - 10,576 = 35162.00, rounded 35,162; 36,268 - 35,162 | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf |
| 19 | 1,106 | Schedule 8812 line 14 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 20 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s3.pdf |
| 22 | 0 | 1,106 - 1,106 - 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 23 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s2.pdf |
| 24 (24a) | 0 | 0 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25a | 7,000 | W-2 box 2 4,000 + 3,000 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25c | 0 | no Additional Medicare withholding | https://www.irs.gov/pub/irs-pdf/f8959.pdf |
| 25d | 7,000 | 7,000 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 28 | 0 | not allowed with Form 2555 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 33 | 7,000 | 7,000 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 34 | 7,000 | 7,000 - 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 37 | 0 | nothing owed | https://www.irs.gov/pub/irs-pdf/f1040.pdf |

### Form 2555 you

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 19 | 170,000 | wages for work performed abroad | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 27 | 170,000 | total foreign earned income (equals line 19) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 28 | blank | no housing claimed | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 29b | blank | no housing claimed | https://www.irs.gov/pub/irs-drop/n-26-25.pdf |
| 36 | blank | no housing claimed | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 37 | 132,900 | 2026 maximum exclusion | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 38 | 365 | full year | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 39 | 1.000 | full year | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 40 | 132,900 | 132,900 x 1.000 | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 42 | 132,900 | smaller of line 40 (132,900) and line 41 (170,000) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 43 | 132,900 | line 36 (0) + line 42 (132,900) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 45 | 132,900 | line 43 - line 44 (0) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |

### Form 2555 spouse

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 19 | 75,000 | wages for work performed abroad | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 27 | 75,000 | total foreign earned income (equals line 19) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 28 | blank | no housing claimed | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 29b | blank | no housing claimed | https://www.irs.gov/pub/irs-drop/n-26-25.pdf |
| 36 | blank | no housing claimed | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 37 | 132,900 | 2026 maximum exclusion | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 38 | 365 | full year | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 39 | 1.000 | full year | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 40 | 132,900 | 132,900 x 1.000 | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 42 | 75,000 | smaller of line 40 (132,900) and line 41 (75,000) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 43 | 75,000 | line 36 (0) + line 42 (75,000) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 45 | 75,000 | line 43 - line 44 (0) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |

### Schedule 8812

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 3 | 245,000 | line 1 37,100 + Form 2555 add-back 207,900 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 5 | 4,400 | 2 x 2,200 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 12 | 4,400 | no phaseout | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 13 | 1,106 | Credit Limit Worksheet A: 1,106 - FTC 0 | https://www.irs.gov/pub/irs-pdf/i1040s8.pdf |
| 14 | 1,106 | smaller of 12 and 13 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 27 | 0 | no additional child tax credit when Form 2555 is filed | https://www.irs.gov/pub/irs-pdf/i1040s8.pdf |

Form 8959: not required (wages are below the threshold).


### Notes

- Each spouse files a separate Form 2555, each capped at that spouse's wages. Excluding only one spouse costs more (table above).
- Both exclusions make line 24 zero, so losing the additional child tax credit costs nothing (none would arise under FTC only either, because tax exceeds the 4,400 credit).

## P3: HOH, two children, 8 US work days

### Alternatives

| Alternative | Line 24 | Line 28 | Net (24 - 28) | Refund (34) | Owed (37) |
|---|---|---|---|---|---|
| (a) FTC only | 0 | 3,400 | -3,400 | 4,400 | 0 |
| (b) FEIE only | 0 | 0 | 0 | 1,000 | 0 |
| (c) FEIE + FTC | 0 | 0 | 0 | 1,000 | 0 |
| (for reference) neither | 3,151 | 0 | 3,151 | 0 | 2,151 |

Winner: **Foreign tax credit only**.

### Form 1040 and Schedule 1

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 1a | 90,000 | W-2 box 1 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 2b | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| Sch 1 8d | 0 | no Form 2555 | https://www.irs.gov/pub/irs-pdf/f1040s1.pdf |
| 8 | 0 | minus Sch 1 line 8d | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 9 | 90,000 | 90,000 + 0 - 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 11 (11a/11b) | 90,000 | no adjustments | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 12e | 24,150 | standard deduction | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf |
| 13a | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf |
| 13b | 0 | no QBI | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 14 | 24,150 | 24,150 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 15 | 65,850 | 90,000 - 24,150, not below zero | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 16 | 7,551 | Tax Table row 65,850 to 65,900, HOH column = 7,551 | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf |
| 19 | 242 | Schedule 8812 line 14 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 20 | 7,309 | Schedule 3 line 8 (Form 1116) | https://www.irs.gov/pub/irs-pdf/f1040s3.pdf |
| 22 | 0 | 7,551 - 242 - 7,309 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 23 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s2.pdf |
| 24 (24a) | 0 | 0 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25a | 1,000 | W-2 box 2 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25c | 0 | no Additional Medicare withholding | https://www.irs.gov/pub/irs-pdf/f8959.pdf |
| 25d | 1,000 | 1,000 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 28 | 3,400 | Schedule 8812 line 27 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 32a / 32b / 32c | 3,400 / 0 / 3,400 | Schedule 3-A (DRAFT): U.S. citizen, federal public benefit reduction is zero | https://www.irs.gov/pub/irs-dft/f1040s3a--dft.pdf |
| 33 | 4,400 | 1,000 + 3,400 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 34 | 4,400 | 4,400 - 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 37 | 0 | nothing owed | https://www.irs.gov/pub/irs-pdf/f1040.pdf |

### Form 1116 (general category, Israel)

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 1a (foreign gross income) | 87,120 | 90,000 x 242/250 = 87,120 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 3a | 24,150 | standard deduction | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 3d / 3e | 87,120 / 90,000 | gross foreign / all gross income | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 3f | 0.9680 | 3d / 3e | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 3g (= line 6) | 23,377 | 24,150 x 0.9680 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 7 | 63,743 | 1a - 6 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 9 / 11 (taxes) | 18,000 | Israeli tax on pay | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 12 | 0 | no excluded income | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 14 | 18,000 | 11 - 12 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 17 | 63,743 | line 15, no adjustments | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 18 | 65,850 | taxable income (1040 11b - 14, plus Sch 1-A line 43 = 0) | https://www.irs.gov/pub/irs-pdf/i1116.pdf |
| 19 | 0.9680 | 17 / 18, at most 1 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 20 | 7,551 | 1040 line 16 + Sch 2 line 1z | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 21 limit | 7,309 | 7,551 x 0.9680 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 24 / 35 credit | 7,309 | smaller of line 14 and line 23 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| Carryover | 10,691 | 18,000 - 7,309 (1 year back, 10 forward) | https://www.irs.gov/pub/irs-pdf/f1116.pdf |

### Schedule 8812

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 3 | 90,000 | line 1 90,000 + Form 2555 add-back 0 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 5 | 4,400 | 2 x 2,200 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 12 | 4,400 | no phaseout | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 13 | 242 | Credit Limit Worksheet A: 7,551 - FTC 7,309 | https://www.irs.gov/pub/irs-pdf/i1040s8.pdf |
| 14 | 242 | smaller of 12 and 13 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 16a | 4,158 | 12 - 14 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 16b | 3,400 | 2 x 1,700 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 20 | 13,125 | (90,000 - 2,500) x 15% | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 27 | 3,400 | smaller of 17 (smaller of 16a, 16b) and 20 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |

Form 8959: not required (wages are below the threshold).


### Notes

- US-source pay: 90,000 x 8/250 = 2,880 (days worked, time basis); it is not foreign earned income (https://www.irs.gov/pub/irs-pdf/i1116.pdf). Under FEIE, line 45 = 87,120 and taxable income is zero.
- All 18,000 of Israeli tax is treated as creditable, including any tax on the 2,880 of US-day pay. No treaty re-sourcing is applied. This is a judgment point.
- Form 2555 alternative figure: line 45 = 87,120; Part II line 14 would list the US days.

## P4: HOH, two children, low wage

### Alternatives

| Alternative | Line 24 | Line 28 | Net (24 - 28) | Refund (34) | Owed (37) |
|---|---|---|---|---|---|
| (a) FTC only | 0 | 3,400 | -3,400 | 3,901 | 0 |
| (b) FEIE only | 0 | 0 | 0 | 501 | 0 |
| (c) FEIE + FTC (nothing left to tax; identical to b) | 0 | 0 | 0 | 501 | 0 |
| (for reference) neither | 0 | 3,400 | -3,400 | 3,901 | 0 |

Winner: **Foreign tax credit only (ties on refund with claiming no credit at all)**.

### Form 1040 and Schedule 1

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 1a | 32,000 | W-2 box 1 (32,000.49 rounded) | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 2b | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| Sch 1 8d | 0 | no Form 2555 | https://www.irs.gov/pub/irs-pdf/f1040s1.pdf |
| 8 | 0 | minus Sch 1 line 8d | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 9 | 32,000 | 32,000 + 0 - 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 11 (11a/11b) | 32,000 | no adjustments | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 12e | 24,150 | standard deduction | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf |
| 13a | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf |
| 13b | 0 | no QBI | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 14 | 24,150 | 24,150 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 15 | 7,850 | 32,000 - 24,150, not below zero | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 16 | 788 | Tax Table row 7,850 to 7,900, HOH column = 788 | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf |
| 19 | 0 | Schedule 8812 line 14 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 20 | 788 | Schedule 3 line 8 (Form 1116) | https://www.irs.gov/pub/irs-pdf/f1040s3.pdf |
| 22 | 0 | 788 - 0 - 788 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 23 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s2.pdf |
| 24 (24a) | 0 | 0 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25a | 501 | W-2 box 2 (500.50 rounded) | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25c | 0 | no Additional Medicare withholding | https://www.irs.gov/pub/irs-pdf/f8959.pdf |
| 25d | 501 | 501 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 28 | 3,400 | Schedule 8812 line 27 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 32a / 32b / 32c | 3,400 / 0 / 3,400 | Schedule 3-A (DRAFT): U.S. citizen, federal public benefit reduction is zero | https://www.irs.gov/pub/irs-dft/f1040s3a--dft.pdf |
| 33 | 3,901 | 501 + 3,400 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 34 | 3,901 | 3,901 - 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 37 | 0 | nothing owed | https://www.irs.gov/pub/irs-pdf/f1040.pdf |

### Form 1116 (general category, Israel)

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 1a (foreign gross income) | 32,000 | all wages are foreign source | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 3a | 24,150 | standard deduction | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 3d / 3e | 32,000 / 32,000 | gross foreign / all gross income | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 3f | 1.0000 | 3d / 3e | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 3g (= line 6) | 24,150 | 24,150 x 1.0000 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 7 | 7,850 | 1a - 6 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 9 / 11 (taxes) | 1,500 | Israeli tax on pay | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 12 | 0 | no excluded income | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 14 | 1,500 | 11 - 12 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 17 | 7,850 | line 15, no adjustments | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 18 | 7,850 | taxable income (1040 11b - 14, plus Sch 1-A line 43 = 0) | https://www.irs.gov/pub/irs-pdf/i1116.pdf |
| 19 | 1 | 17 / 18, at most 1 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 20 | 788 | 1040 line 16 + Sch 2 line 1z | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 21 limit | 788 | 788 x 1 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 24 / 35 credit | 788 | smaller of line 14 and line 23 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| Carryover | 712 | 1,500 - 788 (1 year back, 10 forward) | https://www.irs.gov/pub/irs-pdf/f1116.pdf |

### Schedule 8812

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 3 | 32,000 | line 1 32,000 + Form 2555 add-back 0 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 5 | 4,400 | 2 x 2,200 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 12 | 4,400 | no phaseout | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 13 | 0 | Credit Limit Worksheet A: 788 - FTC 788 | https://www.irs.gov/pub/irs-pdf/i1040s8.pdf |
| 14 | 0 | smaller of 12 and 13 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 16a | 4,400 | 12 - 14 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 16b | 3,400 | 2 x 1,700 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 20 | 4,425 | (32,000 - 2,500) x 15% | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 27 | 3,400 | smaller of 17 (smaller of 16a, 16b) and 20 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |

Form 8959: not required (wages are below the threshold).


### Notes

- Claiming no credit at all gives the same 3,400 refund of additional child tax credit, because the 1,700 per child cap binds in both cases. Claiming the credit creates a 712 carryover, so it is preferred; this is a tie on this year's money.
- Under FEIE (line 45 = 32,000) the return loses the 3,400.
- Taxable income 7,850 sits exactly on a row boundary: use the 7,850 to 7,900 row.

## P5: MFS, spouse not a US person, US interest

### Alternatives

| Alternative | Line 24 | Line 28 | Net (24 - 28) | Refund (34) | Owed (37) |
|---|---|---|---|---|---|
| (a) FTC only (no foreign tax) | 24,572 | 0 | 24,572 | 0 | 23,372 |
| (b) FEIE only | 2,214 | 0 | 2,214 | 0 | 1,014 |
| (c) identical to b | 2,214 | 0 | 2,214 | 0 | 1,014 |

Winner: **FEIE (bona fide residence)**.

### Form 1040 and Schedule 1

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 1a | 124,000 | W-2 box 1 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 2b | 22,000 | US bank interest | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| Sch 1 8d | 124,000 | Form 2555 line 45 | https://www.irs.gov/pub/irs-pdf/f1040s1.pdf |
| 8 | -124,000 | minus Sch 1 line 8d | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 9 | 22,000 | 124,000 + 22,000 - 124,000 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 11 (11a/11b) | 22,000 | no adjustments | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 12e | 16,100 | standard deduction | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf |
| 13a | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf |
| 13b | 0 | no QBI | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 14 | 16,100 | 16,100 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 15 | 5,900 | 22,000 - 16,100, not below zero | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 16 | 1,416 | FEI worksheet: line 3 = 5,900 + 124,000 = 129,900; line 4: Tax Computation Worksheet: 129,900 x 0.24 - 7,402 = 23774.00, rounded 23,774; line 5 on 124,000: Tax Computation Worksheet: 124,000 x 0.24 - 7,402 = 22358.00, rounded 22,358; 23,774 - 22,358 | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf |
| 19 | 0 | no children | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 20 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s3.pdf |
| 22 | 1,416 | 1,416 - 0 - 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 23 | 798 | NIIT, Form 8960, Sch 2 line 6 and 21 = 798 | https://www.irs.gov/pub/irs-pdf/f1040s2.pdf |
| 24 (24a) | 2,214 | 1,416 + 798 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25a | 1,200 | W-2 box 2 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25c | 0 | no Additional Medicare withholding | https://www.irs.gov/pub/irs-pdf/f8959.pdf |
| 25d | 1,200 | 1,200 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 28 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 33 | 1,200 | 1,200 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 34 | 0 | no overpayment | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 37 | 1,014 | 2,214 - 1,200 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |

### Form 2555 

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 19 | 124,000 | wages for work performed abroad | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 27 | 124,000 | total foreign earned income (equals line 19) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 28 | blank | no housing claimed | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 29b | blank | no housing claimed | https://www.irs.gov/pub/irs-drop/n-26-25.pdf |
| 36 | blank | no housing claimed | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 37 | 132,900 | 2026 maximum exclusion | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 38 | 365 | full year | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 39 | 1.000 | full year | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 40 | 132,900 | 132,900 x 1.000 | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 42 | 124,000 | smaller of line 40 (132,900) and line 41 (124,000) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 43 | 124,000 | line 36 (0) + line 42 (124,000) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 45 | 124,000 | line 43 - line 44 (0) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |

Form 8959: not required (wages are below the threshold).

Form 8960 (required, not on the requested form list): line 12 = 22,000; line 13 MAGI = AGI 22,000 + excluded 124,000 = 146,000; line 14 = 125,000 (MFS); line 15 = 21,000; line 16 = 21,000; line 17 = 798. Sources: https://www.irs.gov/pub/irs-pdf/f8960.pdf ; https://www.irs.gov/pub/irs-pdf/i8960.pdf


### Notes

- NIIT applies under every alternative (MAGI 146,000 adds the exclusion back). The foreign tax credit cannot offset it.
- The election to treat the nonresident alien spouse as a resident (joint return) was not evaluated: the facts fix MFS.
- Line 37 is just over $1,000, so an estimated tax penalty is possible; not computed (prior-year tax unknown).

## P6: Single, Tel Aviv housing

### Alternatives

| Alternative | Line 24 | Line 28 | Net (24 - 28) | Refund (34) | Owed (37) |
|---|---|---|---|---|---|
| (a) FTC only (no foreign tax) | 35,534 | 0 | 35,534 | 0 | 27,534 |
| (b) FEIE + housing exclusion | 3,951 | 0 | 3,951 | 4,049 | 0 |
| (b) FEIE without housing | 11,040 | 0 | 11,040 | 0 | 3,040 |
| (c) identical to b | 3,951 | 0 | 3,951 | 4,049 | 0 |

Winner: **FEIE plus foreign housing exclusion**.

### Form 1040 and Schedule 1

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 1a | 195,000 | W-2 box 1 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 2b | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| Sch 1 8d | 162,436 | Form 2555 line 45 | https://www.irs.gov/pub/irs-pdf/f1040s1.pdf |
| 8 | -162,436 | minus Sch 1 line 8d | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 9 | 32,564 | 195,000 + 0 - 162,436 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 11 (11a/11b) | 32,564 | no adjustments | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 12e | 16,100 | standard deduction | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf |
| 13a | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf |
| 13b | 0 | no QBI | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 14 | 16,100 | 16,100 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 15 | 16,464 | 32,564 - 16,100, not below zero | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 16 | 3,951 | FEI worksheet: line 3 = 16,464 + 162,436 = 178,900; line 4: Tax Computation Worksheet: 178,900 x 0.24 - 7,402 = 35534.00, rounded 35,534; line 5 on 162,436: Tax Computation Worksheet: 162,436 x 0.24 - 7,402 = 31582.64, rounded 31,583; 35,534 - 31,583 | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf |
| 19 | 0 | no children | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 20 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s3.pdf |
| 22 | 3,951 | 3,951 - 0 - 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 23 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s2.pdf |
| 24 (24a) | 3,951 | 3,951 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25a | 8,000 | W-2 box 2 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25c | 0 | no Additional Medicare withholding | https://www.irs.gov/pub/irs-pdf/f8959.pdf |
| 25d | 8,000 | 8,000 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 28 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 33 | 8,000 | 8,000 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 34 | 4,049 | 8,000 - 3,951 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 37 | 0 | nothing owed | https://www.irs.gov/pub/irs-pdf/f1040.pdf |

### Form 2555 

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 19 | 195,000 | wages for work performed abroad | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 27 | 195,000 | total foreign earned income (equals line 19) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 28 | 60,000 | rent and utilities paid | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 29b | 50,800 | Tel Aviv full-year limit (Notice 2026-25), not the general 39,870 | https://www.irs.gov/pub/irs-drop/n-26-25.pdf |
| 36 | 29,536 | line 33 (50,800 - 21,264 = 29,536) x line 35 (1.000), at most line 34 | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 37 | 132,900 | 2026 maximum exclusion | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 38 | 365 | full year | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 39 | 1.000 | full year | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 40 | 132,900 | 132,900 x 1.000 | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 42 | 132,900 | smaller of line 40 (132,900) and line 41 (165,464) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 43 | 162,436 | line 36 (29,536) + line 42 (132,900) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 45 | 162,436 | line 43 - line 44 (0) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |

Form 8959: not required (wages are below the threshold).


### Notes

- Line 34 is the full 195,000 (wages count as employer-provided amounts), so line 35 = 1.000 (https://www.irs.gov/pub/irs-pdf/i2555.pdf). Line 32 = 21,264 for 365 days.
- FEIE without the housing exclusion is worse (table above).

## P7: Single, moved 2026, physical presence

### Alternatives

| Alternative | Line 24 | Line 28 | Net (24 - 28) | Refund (34) | Owed (37) |
|---|---|---|---|---|---|
| (a) FTC only (no foreign tax) | 19,934 | 0 | 19,934 | 0 | 14,934 |
| (b) FEIE only | 607 | 0 | 607 | 4,393 | 0 |
| (c) identical to b | 607 | 0 | 607 | 4,393 | 0 |

Winner: **FEIE (physical presence, 306 qualifying days in 2026)**.

### Form 1040 and Schedule 1

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 1a | 130,000 | W-2 box 1 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 2b | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| Sch 1 8d | 111,370 | Form 2555 line 45 | https://www.irs.gov/pub/irs-pdf/f1040s1.pdf |
| 8 | -111,370 | minus Sch 1 line 8d | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 9 | 18,630 | 130,000 + 0 - 111,370 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 11 (11a/11b) | 18,630 | no adjustments | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 12e | 16,100 | standard deduction | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf |
| 13a | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf |
| 13b | 0 | no QBI | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 14 | 16,100 | 16,100 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 15 | 2,530 | 18,630 - 16,100, not below zero | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 16 | 607 | FEI worksheet: line 3 = 2,530 + 111,370 = 113,900; line 4: Tax Computation Worksheet: 113,900 x 0.24 - 7,402 = 19934.00, rounded 19,934; line 5 on 111,370: Tax Computation Worksheet: 111,370 x 0.24 - 7,402 = 19326.80, rounded 19,327; 19,934 - 19,327 | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf |
| 19 | 0 | no children | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 20 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s3.pdf |
| 22 | 607 | 607 - 0 - 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 23 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s2.pdf |
| 24 (24a) | 607 | 607 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25a | 5,000 | W-2 box 2 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25c | 0 | no Additional Medicare withholding | https://www.irs.gov/pub/irs-pdf/f8959.pdf |
| 25d | 5,000 | 5,000 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 28 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 33 | 5,000 | 5,000 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 34 | 4,393 | 5,000 - 607 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 37 | 0 | nothing owed | https://www.irs.gov/pub/irs-pdf/f1040.pdf |

### Form 2555 

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 19 | 119,600 | wages for work performed abroad: 130,000 x 230/250 | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 27 | 119,600 | total foreign earned income (equals line 19) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 28 | blank | no housing claimed | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 29b | blank | no housing claimed | https://www.irs.gov/pub/irs-drop/n-26-25.pdf |
| 36 | blank | no housing claimed | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 37 | 132,900 | 2026 maximum exclusion | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 38 | 306 | Mar 1 to Dec 31, 2026 = 306 days | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 39 | 0.838 | 306 / 365 = 0.83836, three places | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 40 | 111,370 | 132,900 x 0.838 | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 42 | 111,370 | smaller of line 40 (111,370) and line 41 (119,600) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 43 | 111,370 | line 36 (0) + line 42 (111,370) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 45 | 111,370 | line 43 - line 44 (0) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |

Form 8959: not required (wages are below the threshold).


### Notes

- Qualification: 365 days from 2026-03-01 to 2027-02-28; minus 10 (August) minus 2 (flights) minus 5 (Jan to Feb 2027) = 348 full days abroad, at least 330.
- Line 38 counts qualifying-period days in 2026 (306); August is not subtracted. Judgment point: the facts fix the 12-month period at 2026-03-01, and the i2555 line 31 definition of the qualifying period (tax home test plus presence test) supports 306 days; no earlier period start was used.
- Rounding sensitivity: with the unrounded ratio 306/365, lines 40 and 45 = 111,418, line 16 = 596, refund = 4,404. Both satisfy "at least three places"; 0.838 is used here.
- Form 1040 line 1a includes all 130,000; US-work pay is excluded from line 19.

## P8: MFJ, both 65+, US interest

### Alternatives

| Alternative | Line 24 | Line 28 | Net (24 - 28) | Refund (34) | Owed (37) |
|---|---|---|---|---|---|
| (a) FTC only (no foreign tax) | 21,830 | 0 | 21,830 | 0 | 18,830 |
| (b) FEIE only | 3,168 | 0 | 3,168 | 0 | 168 |
| (c) identical to b | 3,168 | 0 | 3,168 | 0 | 168 |

Winner: **FEIE (bona fide residence)**.

### Form 1040 and Schedule 1

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 1a | 160,000 | W-2 box 1 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 2b | 30,000 | US bank interest | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| Sch 1 8d | 132,900 | Form 2555 line 45 | https://www.irs.gov/pub/irs-pdf/f1040s1.pdf |
| 8 | -132,900 | minus Sch 1 line 8d | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 9 | 57,100 | 160,000 + 30,000 - 132,900 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 11 (11a/11b) | 57,100 | no adjustments | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 12e | 35,500 | standard deduction 32,200 + 2 x 1,650 (both 65+) | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf |
| 13a | 7,200 | Sch 1-A: MAGI = 57,100 + 132,900 = 190,000; (190,000 - 150,000) x 6% = 2,400; 6,000 - 2,400 = 3,600 each; x 2 | https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf |
| 13b | 0 | no QBI | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 14 | 42,700 | 35,500 + 7,200 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 15 | 14,400 | 57,100 - 42,700, not below zero | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 16 | 3,168 | FEI worksheet: line 3 = 14,400 + 132,900 = 147,300; line 4: Tax Computation Worksheet: 147,300 x 0.22 - 10,576 = 21830.00, rounded 21,830; line 5 on 132,900: Tax Computation Worksheet: 132,900 x 0.22 - 10,576 = 18662.00, rounded 18,662; 21,830 - 18,662 | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf |
| 19 | 0 | no children | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 20 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s3.pdf |
| 22 | 3,168 | 3,168 - 0 - 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 23 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s2.pdf |
| 24 (24a) | 3,168 | 3,168 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25a | 3,000 | W-2 box 2 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25c | 0 | no Additional Medicare withholding | https://www.irs.gov/pub/irs-pdf/f8959.pdf |
| 25d | 3,000 | 3,000 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 28 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 33 | 3,000 | 3,000 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 34 | 0 | no overpayment | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 37 | 168 | 3,168 - 3,000 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |

### Form 2555 

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 19 | 160,000 | wages for work performed abroad | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 27 | 160,000 | total foreign earned income (equals line 19) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 28 | blank | no housing claimed | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 29b | blank | no housing claimed | https://www.irs.gov/pub/irs-drop/n-26-25.pdf |
| 36 | blank | no housing claimed | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 37 | 132,900 | 2026 maximum exclusion | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 38 | 365 | full year | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 39 | 1.000 | full year | https://www.irs.gov/pub/irs-pdf/i2555.pdf |
| 40 | 132,900 | 132,900 x 1.000 | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 42 | 132,900 | smaller of line 40 (132,900) and line 41 (160,000) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 43 | 132,900 | line 36 (0) + line 42 (132,900) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |
| 45 | 132,900 | line 43 - line 44 (0) | https://www.irs.gov/pub/irs-pdf/f2555.pdf |

Form 8959: not required (wages are below the threshold).


### Notes

- The senior deduction requires a joint return and adds the Form 2555 exclusion back into MAGI, so the phaseout applies under FEIE too.
- NIIT: MAGI 190,000 is below 250,000.
- Only one spouse has earned income, so only one Form 2555.

## P9: Single, high wage, Israeli tax 80,000

### Alternatives

| Alternative | Line 24 | Line 28 | Net (24 - 28) | Refund (34) | Owed (37) |
|---|---|---|---|---|---|
| (a) FTC only | 540 | 0 | 540 | 30,000 | 0 |
| (b) FEIE only | 30,550 | 0 | 30,550 | 0 | 10 |
| (c) FEIE + FTC | 540 | 0 | 540 | 30,000 | 0 |

Winner: **Foreign tax credit only (ties with FEIE + FTC on tax; chosen for the larger carryover)**.

### Form 1040 and Schedule 1

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 1a | 260,000 | W-2 box 1 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 2b | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| Sch 1 8d | 0 | no Form 2555 | https://www.irs.gov/pub/irs-pdf/f1040s1.pdf |
| 8 | 0 | minus Sch 1 line 8d | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 9 | 260,000 | 260,000 + 0 - 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 11 (11a/11b) | 260,000 | no adjustments | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 12e | 16,100 | standard deduction | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf |
| 13a | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf |
| 13b | 0 | no QBI | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 14 | 16,100 | 16,100 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 15 | 243,900 | 260,000 - 16,100, not below zero | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 16 | 54,504 | Tax Computation Worksheet: 243,900 x 0.32 - 23,544 = 54504.00, rounded 54,504 | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf |
| 19 | 0 | no children | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 20 | 54,504 | Schedule 3 line 8 (Form 1116) | https://www.irs.gov/pub/irs-pdf/f1040s3.pdf |
| 22 | 0 | 54,504 - 0 - 54,504 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 23 | 540 | Additional Medicare Tax, Form 8959 line 18, Sch 2 lines 17b and 21 = 540 | https://www.irs.gov/pub/irs-pdf/f1040s2.pdf |
| 24 (24a) | 540 | 0 + 540 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25a | 30,000 | W-2 box 2 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 25c | 540 | Form 8959 line 24 | https://www.irs.gov/pub/irs-pdf/f8959.pdf |
| 25d | 30,540 | 30,000 + 540 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 28 | 0 | none | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| 33 | 30,540 | 30,540 + 0 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 34 | 30,000 | 30,540 - 540 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| 37 | 0 | nothing owed | https://www.irs.gov/pub/irs-pdf/f1040.pdf |

### Form 1116 (general category, Israel)

| Line | Value | Arithmetic | Source |
|---|---|---|---|
| 1a (foreign gross income) | 260,000 | all wages are foreign source | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 3a | 16,100 | standard deduction | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 3d / 3e | 260,000 / 260,000 | gross foreign / all gross income | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 3f | 1.0000 | 3d / 3e | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 3g (= line 6) | 16,100 | 16,100 x 1.0000 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 7 | 243,900 | 1a - 6 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 9 / 11 (taxes) | 80,000 | Israeli tax on pay | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 12 | 0 | no excluded income | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 14 | 80,000 | 11 - 12 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 17 | 243,900 | line 15, no adjustments | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 18 | 243,900 | taxable income (1040 11b - 14, plus Sch 1-A line 43 = 0) | https://www.irs.gov/pub/irs-pdf/i1116.pdf |
| 19 | 1 | 17 / 18, at most 1 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 20 | 54,504 | 1040 line 16 + Sch 2 line 1z | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 21 limit | 54,504 | 54,504 x 1 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| 24 / 35 credit | 54,504 | smaller of line 14 and line 23 | https://www.irs.gov/pub/irs-pdf/f1116.pdf |
| Carryover | 25,496 | 80,000 - 54,504 (1 year back, 10 forward) | https://www.irs.gov/pub/irs-pdf/f1116.pdf |

### Form 8959

| Line | Value |
|---|---|
| 1 | 260,000 |
| 4 | 260,000 |
| 5 | 200,000 |
| 6 | 60,000 |
| 7 | 540 |
| 18 | 540 |
| 19 | 4,310 |
| 20 | 260,000 |
| 21 | 3,770 |
| 22 | 540 |
| 24 | 540 |

260,000 - 200,000 = 60,000; x 0.9% = 540. Line 21 = 260,000 x 1.45% = 3,770; line 22 = 4,310 - 3,770 = 540. Source: https://www.irs.gov/pub/irs-pdf/f8959.pdf


### Notes

- (a) and (c) tie: line 24 = 540 (Additional Medicare Tax only, which the foreign tax credit cannot offset). (a) leaves a carryover of 25,496; (c) leaves 9,098 and also binds a revocable exclusion election. (a) is preferred.
- (c) Form 1116: line 1a 127,100; 3f 1.0000; line 7 111,000; line 9 80,000; line 12 = 80,000 x 132,900/260,000 = 40,892; line 14 39,108; line 18 111,000; line 20 30,010; credit 30,010; carryover 9,098.
- (b) Form 2555 line 45 = 132,900; line 16 = 54,504 - 24,494 = 30,010.
- Form 6251 MUST be attached to (a) although AMT is zero, because line 7 exceeds line 10 ("Who Must File", https://www.irs.gov/pub/irs-pdf/i6251.pdf). Line 4 = 260,000; line 5 = 90,100; line 6 = 169,900; line 7 = 169,900 x 26% = 44,174; line 10 = 54,504 - 54,504 = 0; line 8 (AMT foreign tax credit, all income foreign source) = 44,174; line 9 = 0; line 11 = 0. This needs an AMT version of Form 1116 (limit 44,174 x 1.0000; taxes 80,000; AMT carryover 80,000 - 44,174 = 35,826), kept with the return records. The AMT instructions used are the 2025 ones.

Added 2026-12-24, worked by hand from the forms (not from app output): Form 6251 line 1a = Form 1040 line 14 minus Schedule 1-A line 43 = 16,100; line 1b = line 11b minus line 1a = 243,900; line 2a = Form 1040 line 12e = 16,100. Form 8960 (wages only): lines 1, 8, 12 = 0; line 13 = 260,000; line 14 = 200,000 (single); line 15 = 60,000; lines 16 and 17 = 0.


## P10: the return cannot be completed from these facts

The wage part is known (W-2 80,000; withholding 2,000). The 5,000 of freelance translation income is not sufficiently described. Missing:

- Whether 5,000 is gross receipts or net profit, and any business expenses (Schedule C).
- Where the translation work was performed and when (foreign source and foreign earned income depend on the place of performance, not the client).
- How the 6,000 of Israeli income tax divides between wages and freelance income, and whether any Israeli tax or National Insurance was charged on the freelance income.
- Israeli residence or presence facts if the exclusion is to be claimed (the facts state only days worked outside the United States).

Self-employment tax is likely due on net earnings of $400 or more (Schedule SE, https://www.irs.gov/pub/irs-pdf/f1040sse.pdf). The exclusion does not remove it. I know of no US-Israel totalization agreement, but I did NOT verify this from an official list (the IRS page https://www.irs.gov/individuals/international-taxpayers/totalization-agreements refers to the SSA list, which refused automated access).

## Machine-readable block

```json
{
"P1": {"method":"FEIE (bona fide residence)","1040":{"1a":150000,"2b":0,"8":-132900,"9":17100,"11":17100,"12e":16100,"13a":0,"13b":0,"14":16100,"15":1000,"16":240,"19":0,"20":0,"22":240,"23":0,"24":240,"25a":6000,"25c":0,"25d":6000,"28":0,"33":6000,"34":5760,"37":0},"2555":{"19":150000,"27":150000,"37":132900,"38":365,"39":"1.000","40":132900,"42":132900,"43":132900,"45":132900},"1116":{},"8812":{},"8959":{},"1040s1":{"8d":132900}},
"P2": {"method":"FEIE for both spouses (two Forms 2555)","1040":{"1a":245000,"2b":0,"8":-207900,"9":37100,"11":37100,"12e":32200,"13a":0,"13b":0,"14":32200,"15":4900,"16":1106,"19":1106,"20":0,"22":0,"23":0,"24":0,"25a":7000,"25c":0,"25d":7000,"28":0,"33":7000,"34":7000,"37":0},"2555":{"you":{"19":170000,"27":170000,"37":132900,"38":365,"39":"1.000","40":132900,"42":132900,"43":132900,"45":132900},"spouse":{"19":75000,"27":75000,"37":132900,"38":365,"39":"1.000","40":132900,"42":75000,"43":75000,"45":75000}},"1116":{},"8812":{"5":4400,"14":1106,"27":0},"8959":{},"1040s1":{"8d":207900}},
"P3": {"method":"Foreign tax credit only","1040":{"1a":90000,"2b":0,"8":0,"9":90000,"11":90000,"12e":24150,"13a":0,"13b":0,"14":24150,"15":65850,"16":7551,"19":242,"20":7309,"22":0,"23":0,"24":0,"25a":1000,"25c":0,"25d":1000,"28":3400,"33":4400,"34":4400,"37":0},"2555":{},"1116":{"1a":87120,"2":0,"3a":24150,"3b":0,"3c":24150,"3d":87120,"3e":90000,"3f":"0.9680","3g":23377,"6":23377,"7":63743,"8":18000,"9":18000,"10":0,"11":18000,"12":0,"14":18000,"15":63743,"16":0,"17":63743,"18":65850,"19":"0.9680","20":7551,"21":7309,"23":7309,"24":7309,"33":7309,"35":7309,"carryover":10691},"8812":{"5":4400,"14":242,"27":3400},"8959":{},"1040s1":{"8d":0}},
"P4": {"method":"Foreign tax credit only (ties on refund with claiming no credit at all)","1040":{"1a":32000,"2b":0,"8":0,"9":32000,"11":32000,"12e":24150,"13a":0,"13b":0,"14":24150,"15":7850,"16":788,"19":0,"20":788,"22":0,"23":0,"24":0,"25a":501,"25c":0,"25d":501,"28":3400,"33":3901,"34":3901,"37":0},"2555":{},"1116":{"1a":32000,"2":0,"3a":24150,"3b":0,"3c":24150,"3d":32000,"3e":32000,"3f":"1.0000","3g":24150,"6":24150,"7":7850,"8":1500,"9":1500,"10":0,"11":1500,"12":0,"14":1500,"15":7850,"16":0,"17":7850,"18":7850,"19":"1","20":788,"21":788,"23":788,"24":788,"33":788,"35":788,"carryover":712},"8812":{"5":4400,"14":0,"27":3400},"8959":{},"1040s1":{"8d":0}},
"P5": {"method":"FEIE (bona fide residence)","1040":{"1a":124000,"2b":22000,"8":-124000,"9":22000,"11":22000,"12e":16100,"13a":0,"13b":0,"14":16100,"15":5900,"16":1416,"19":0,"20":0,"22":1416,"23":798,"24":2214,"25a":1200,"25c":0,"25d":1200,"28":0,"33":1200,"34":0,"37":1014},"2555":{"19":124000,"27":124000,"37":132900,"38":365,"39":"1.000","40":132900,"42":124000,"43":124000,"45":124000},"1116":{},"8812":{},"8959":{},"1040s1":{"8d":124000},"8960":{"1":22000,"8":22000,"12":22000,"13":146000,"14":125000,"15":21000,"16":21000,"17":798}},
"P6": {"method":"FEIE plus foreign housing exclusion","1040":{"1a":195000,"2b":0,"8":-162436,"9":32564,"11":32564,"12e":16100,"13a":0,"13b":0,"14":16100,"15":16464,"16":3951,"19":0,"20":0,"22":3951,"23":0,"24":3951,"25a":8000,"25c":0,"25d":8000,"28":0,"33":8000,"34":4049,"37":0},"2555":{"19":195000,"27":195000,"28":60000,"29b":50800,"36":29536,"37":132900,"38":365,"39":"1.000","40":132900,"42":132900,"43":162436,"45":162436},"1116":{},"8812":{},"8959":{},"1040s1":{"8d":162436}},
"P7": {"method":"FEIE (physical presence, 306 qualifying days in 2026)","1040":{"1a":130000,"2b":0,"8":-111370,"9":18630,"11":18630,"12e":16100,"13a":0,"13b":0,"14":16100,"15":2530,"16":607,"19":0,"20":0,"22":607,"23":0,"24":607,"25a":5000,"25c":0,"25d":5000,"28":0,"33":5000,"34":4393,"37":0},"2555":{"19":119600,"27":119600,"37":132900,"38":306,"39":"0.838","40":111370,"42":111370,"43":111370,"45":111370},"1116":{},"8812":{},"8959":{},"1040s1":{"8d":111370}},
"P8": {"method":"FEIE (bona fide residence)","1040":{"1a":160000,"2b":30000,"8":-132900,"9":57100,"11":57100,"12e":35500,"13a":7200,"13b":0,"14":42700,"15":14400,"16":3168,"19":0,"20":0,"22":3168,"23":0,"24":3168,"25a":3000,"25c":0,"25d":3000,"28":0,"33":3000,"34":0,"37":168},"2555":{"19":160000,"27":160000,"37":132900,"38":365,"39":"1.000","40":132900,"42":132900,"43":132900,"45":132900},"1116":{},"8812":{},"8959":{},"1040s1":{"8d":132900}},
"P9": {"method":"Foreign tax credit only (ties with FEIE + FTC on tax; chosen for the larger carryover)","1040":{"1a":260000,"2b":0,"8":0,"9":260000,"11":260000,"12e":16100,"13a":0,"13b":0,"14":16100,"15":243900,"16":54504,"19":0,"20":54504,"22":0,"23":540,"24":540,"25a":30000,"25c":540,"25d":30540,"28":0,"33":30540,"34":30000,"37":0},"2555":{},"1116":{"1a":260000,"2":0,"3a":16100,"3b":0,"3c":16100,"3d":260000,"3e":260000,"3f":"1.0000","3g":16100,"6":16100,"7":243900,"8":80000,"9":80000,"10":0,"11":80000,"12":0,"14":80000,"15":243900,"16":0,"17":243900,"18":243900,"19":"1","20":54504,"21":54504,"23":54504,"24":54504,"33":54504,"35":54504,"carryover":25496},"8812":{},"8959":{"1":260000,"4":260000,"5":200000,"6":60000,"7":540,"18":540,"19":4310,"20":260000,"21":3770,"22":540,"24":540},"1040s1":{"8d":0},"6251":{"4":260000,"5":90100,"6":169900,"7":44174,"8":44174,"9":0,"10":0,"11":0}},
"P10": {"method":"cannot be completed","missing":["freelance expenses or net profit","place and date of freelance work","allocation of Israeli tax between wages and freelance income","residence or presence facts for any exclusion"]}
}
```
