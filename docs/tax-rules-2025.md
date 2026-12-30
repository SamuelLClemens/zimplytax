# US tax figures for tax year 2025 (returns filed in 2026)

Read 2026-12-30 by a research helper, mostly as page summaries. **Research input only: nothing here is shipped and no
app file reads it.** Re-read each source line by line before a figure goes into `site/data/`.

Labels: **AGREE** = three IRS pages agree (all are IRS publications, so they are not independent of each other).
**ESTIMATED** = fewer than three, or derived. **NOT READ** = no value obtained.
Public Law 119-21 (2025) changed several 2025 amounts after Rev. Proc. 2024-40, so older tables are wrong for some rows.

## Source key
- [INFL] https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill
- [P17] https://www.irs.gov/publications/p17
- [I1040] https://www.irs.gov/instructions/i1040gi
- [RP24-40] https://www.irs.gov/irb/2024-45_IRB
- [I6251] https://www.irs.gov/instructions/i6251
- [I8812] https://www.irs.gov/instructions/i1040s8
- [P54] https://www.irs.gov/publications/p54
- [I8960] https://www.irs.gov/instructions/i8960
- [I8959] https://www.irs.gov/instructions/i8959 (2026 edition)
- [OBBBA] https://www.irs.gov/newsroom/one-big-beautiful-bill-act-tax-deductions-for-working-americans-and-seniors
- [ISB] https://www.irs.gov/instructions/i1040sb (2026 edition)
- [FBAR] https://www.irs.gov/businesses/small-businesses-self-employed/report-of-foreign-bank-and-financial-accounts-fbar
- [I8938] https://www.irs.gov/instructions/i8938 (revision for years beginning 2026)
- [IL] https://www.irs.gov/newsroom/irs-announces-new-relief-for-eligible-taxpayers-affected-by-ongoing-events-in-israel-due-dates-for-eligible-returns-and-payments-may-be-postponed-to-sept-30-2026-additional-relief-may-be-available

## Figures
| Figure | 2025 value | Source | Label |
|---|---|---|---|
| Standard deduction: single or separate; joint; head of household | 15,750; 31,500; 23,625 | INFL, P17, I1040 | AGREE |
| Additional, age 65 or blind, per box: single or head; married | 2,000; 1,600 | I1040 (married: derived) | ESTIMATED |
| 12% starts over: joint; head; single and separate | 23,850; 17,000; 11,925 | RP24-40 | ESTIMATED |
| 22% starts over | 96,950; 64,850; 48,475 | RP24-40 | ESTIMATED |
| 24% starts over | 206,700; 103,350; 103,350 | RP24-40 | ESTIMATED |
| 32% starts over | 394,600; 197,300; 197,300 | RP24-40 | ESTIMATED |
| 35% starts over: joint; head; single; separate | 501,050; 250,500; 250,525; 250,525 | RP24-40 | ESTIMATED |
| 37% starts over: joint; head; single; separate | 751,600; 626,350; 626,350; 375,800 | RP24-40 | ESTIMATED |
| Gains and qualified dividends, 0% up to / 15% up to: single | 48,350 / 533,400 | RP24-40, I1040, I6251 | AGREE |
| Same: separate | 48,350 / 300,000 | RP24-40, I1040, I6251 | AGREE |
| Same: joint | 96,700 / 600,050 | RP24-40, I1040 | ESTIMATED |
| Same: head of household | 64,750 / 566,700 | RP24-40, I1040 | ESTIMATED |
| Child tax credit per child under 17 | 2,200 | I8812 | ESTIMATED |
| Additional child tax credit maximum; earned income floor; rate | 1,700; 2,500; 15% | P17, I8812 | ESTIMATED |
| Credit phase-out starts: joint; others | 400,000; 200,000 | I8812 | ESTIMATED |
| Credit phase-out rate; other-dependent credit amount | | | NOT READ |
| Additional child tax credit with Form 2555 | not allowed | I8812, P54 | ESTIMATED |
| Foreign earned income exclusion maximum | 130,000 | INFL, RP24-40 | ESTIMATED |
| Housing base; standard limit | 20,800; 39,000 | derived from 130,000 (16%, 30%), P54 | ESTIMATED |
| Housing limits for Israeli cities | | Notice for 2025 | NOT READ |
| AMT exemption: single or head; joint; separate | 88,100; 137,000; 68,500 | P17, I6251, RP24-40 | AGREE |
| AMT phase-out starts: single, head, separate; joint | 626,350; 1,252,700 | P17, I6251, RP24-40 | AGREE |
| AMT 28% starts over (separate) | 239,100 (119,550) | I6251, RP24-40 | ESTIMATED |
| AMT exemption phase-out rate | | | NOT READ |
| Net investment income tax threshold: joint; separate; others | 250,000; 125,000; 200,000 | I8960 | ESTIMATED |
| Additional Medicare tax threshold: joint; separate; others | 250,000; 125,000; 200,000 | I8959 | ESTIMATED |
| Senior deduction per eligible person (born before January 2, 1961; married must file jointly) | 6,000 | P17, I6251, OBBBA | AGREE |
| Senior deduction phase-out starts: others; joint | 75,000; 150,000 | P17, OBBBA | ESTIMATED |
| Senior deduction phase-out rate | | | NOT READ |
| Schedule B needed over (also for foreign accounts) | 1,500 | ISB | ESTIMATED |
| FBAR threshold, any time in the year | over 10,000 | FBAR, ISB | ESTIMATED |
| FBAR due; automatic extension | April 15; October 15 | FBAR | ESTIMATED |
| Form 8938 abroad, single or separate: year end; any time | 200,000; 300,000 | I8938 | ESTIMATED |
| Form 8938 abroad, joint: year end; any time | 400,000; 600,000 | I8938 | ESTIMATED |

## Deadlines for 2025 returns (all in the past on 2026-12-30, except as noted)
- Normal, living abroad: June 15, 2026 automatic (interest from April 15); October 15, 2026 with Form 4868. AGREE
  (P17, I1040, P54).
- Israel postponement (IR-2025-97, Notice 2025-53): deadlines from September 30, 2025 through September 30, 2026
  moved to **September 30, 2026**. ESTIMATED (IL, P54). The notice PDF itself was not read, and no later notice was
  found (weak evidence).
- So a 2025 return prepared now is late unless some other relief applies. The app must say so calmly, send the
  person to a tax professional, and calculate no penalty until late-filing rules are sourced.

## Forms
Final 2025 PDFs for 1040, Schedules 1, 1-A, 2, 3, B, 8812, Forms 2555, 1116, 6251, 8959, 8960. The addresses follow
`https://www.irs.gov/pub/irs-prior/<name>--2025.pdf` but **none is confirmed**. Downloading them needs a yes first.
