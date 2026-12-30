# ZT-DIV: help with other income, step 1 plus dividends (step 1 built, dividends not)

Decided by the owner on 2026-12-28 (form in the CEO chat, relayed): "Step 1 plus dividends".
Specification of the list and the cards: `docs/zt-other-income2-spec.md`. This page is the plan. Built: ZT-1116 and ZT-DIV-1. No dividend figure exists yet.

## 1. The app today
- Income it works out: W-2 pay and US bank interest. Israeli tax counts only on pay.
- It compares three ways (foreign tax credit, Form 1116; exclusion, Form 2555; both) and shows the lowest tax. A couple
  has four ways: nobody, one, the other, or both exclude.
- "Other income" is one yes or no question per person. "Yes" shows a red stop, and Forms 6251 and 8960 are not worked out.
- Form 1040 lines 3a and 3b are always empty. Line 16 uses ordinary rates only. Form 1116 is general category only.

## 2. Build, change or stop: build
- MyExpatTaxes lists Schedule B, Schedule D, Forms 1116 and 2555 (https://help.myexpattaxes.com/articles/which-forms-do-i-fill-out-with-myexpattaxes).
- Expatfile names Form 1099-DIV in a search result; its pages refused the reader, so nothing more is known.
- IRS Free File Fillable Forms is closed until January 2027 (https://www.irs.gov/e-file-providers/free-file-fillable-forms).
- None of the three was seen to work fully on the device. That is the reason to build, and it is a reading, not a proven gap.

## 3. Slices, one PR each, in this order
**ZT-1116: the credit fix (built 2026-12-28; owner: "Fix it now", form, relayed).** First, because dividends use the same form.
- Fault: for a person aged 65 or older, `js/tax/ftc.js` left the senior deduction inside Form 1116 lines 3a and 18.
  The fix takes it out of both. Sources: the posted 2025 instructions (https://www.irs.gov/instructions/i1116, "New
  legislation", lines 3b and 18), the 2026 draft (reminders, lines 3b and 18), and the law: 26 U.S.C. 904(b)(1) leaves out
  section 151 deductions, and the senior deduction is section 151(d)(5)(C). It does not depend on a draft.
- Measured on 1,344 invented returns aged 65 or older: the credit of the winning way is wrong in 86 (too low in 85, too high
  in 1), by 641 dollars at most, and the best way changes in 13. It needs the exclusion plus income that is not foreign pay.
  In all other cases the credit is right, but the printed lines 3a, 3g, 6, 7, 15, 17 and 18 are wrong.
- Trap: `form6251` calls `computeForm1116` with lines 11b, 14 and 16 only, and its line 4 never held the senior deduction.
  Read from `ret.lines` the amount is undefined there and gives NaN; read from `ctx` it is added twice. The inner call
  passes zero in words.
- Done when: line 3a holds the standard deduction only, line 18 adds back Schedule 1-A line 43 (line 37 on the 2025
  schedule); the credit inside Form 6251 is unchanged, with a golden case at 65 that has minimum tax and a credit; a second
  calculation from the IRS papers agrees on at least three returns at 65, one of them where the best way changes; and every
  return under 65 is unchanged.
- Result: a helper (Sonnet) worked out four returns at 65 from the IRS papers alone (cases s1 to s4 in `scripts/test_optimize.js`).
  All 292 compared figures agree, and the best way changes in two. It opened no project file, but it could see commit titles that
  name the fault. The general instructions are the 2025 editions. Unclear there: how lines 3a to 3e treat excluded income; it
  followed the text of each line, as the app does.
- Old and new engine on 16,200 invented returns: 6,480 under 65, none changed; 9,720 at 65 or older, the credit of the winning way
  changes in 66 (59 up, 7 down), by 744 dollars at most, and the best way changes in 29.
- No return found has both a senior deduction and a minimum tax to pay: the deduction is gone before that. The golden cases
  s4 and s5 therefore check the credit inside Form 6251 (line 8) while the deduction is there. Case s5 has no second calculation.

**ZT-1116-PDF: the 2026 paper.** The app ships the 2025 PDF; the 2026 form is posted ("Created 7/1/26", no draft mark). Swap the
PDF and the map, read every field name from the real file, drop the flag `FORM_1116_2025_EDITION`. The fix above does not wait.

**ZT-DIV-1: the list, no tax figure.**
- "Yes" opens check boxes: dividends; shares or funds sold; Israeli mutual fund or ETF; rent; own business; pension or
  National Insurance; share of a company; something else; I am not sure. One card per kind, one per person of a couple.
- One printable page, "What to bring to a professional". English and Hebrew, 375 and 1440 px.
- Every stop stays. An old save with "yes" keeps its stop and is asked the list once.
- Done when: every engine figure is identical before and after, and an old save opens with nothing lost.
- Go: the owner chose "Dividends, small" on a form in the CEO chat, 2026-12-28 (relayed). Branch `feat/zt-div-1`.
- Built: question type `checks` (`js/lib/interview.js`), questions `otherIncomeKinds` and `spouseOtherIncomeKinds`, page `#/bring`
  (`js/screens/bring.js`), a link to it in the red stop box. The page has no name and no amount.
- Proof: `js/tax/` and `data/tax-2026.json` are untouched; `test_interview.js` section 7 (no kind changes the engine input or a
  figure); `scripts/verify_bring.py` on the screen. Sources: `docs/bring-forms-sources.md`.

- Separate check by a helper (Sonnet), 2026-12-28: 8,000 invented returns, old engine against new, 0 differences. It used no browser.
  Its nine faults, each confirmed in the code or the sources, then fixed on 2026-12-29:
  1. Old save: with "yes" and no tick, review, result and forms showed no red stop until the list was answered (no figures either).
     Now `firstUnanswered` skips a list of ticks, because no figure needs it: an old save shows every figure and warning at once.
  2. Shares or funds sold: say that the sale of a fund outside the US can need Form 8621 too.
  3. Pension: the card lists SSA-1099 but says nothing about US Social Security. The page now points to
     Article 21 of the treaty and gives the question to ask. It states no result.
  4. Company: no line for a US corporation; an S corporation also gives a Schedule K-1; Form 5471 also covers officers and directors.
  5. Dividends: a bank account outside the US alone also asks for Schedule B (part III).
  6. Keyboard help says that arrow keys pick an answer: for check boxes it is the space bar.
  7. "PFIC" and "asset test" are not plain words. Hebrew for statements reads like the institution's own yearly report.
  8. "Change" on `#/bring` returns to review, not to the page.
  9. `css/app.css` print rule: without `:has()` the whole rule drops, with the older `.skip` part. Split it in two.

**ZT-DIV-2: the engine only.** No screen reaches it. Golden tests plus the second calculation of section 7.

**ZT-DIV-3: questions, forms, words.** Lifting the red stop is the last change of the slice. It lifts only when all are true:
1. each person who said "yes" ticked at least one kind, and every tick is dividends;
2. every follow-up question of section 4 is answered, none with "not sure";
3. no stop of section 4, 8 or 9 applies.

Done when: one test per stop proves that it holds; an empty list, an old save, one person with dividends and the other with
rent, a dependent, and box 1b above box 1a all keep the stop; the numbers on the PDF equal the engine; both languages pass at
375 and 1440 px.

## 4. First version of dividends
Worked out: dividends on a US Form 1099-DIV with numbers only in boxes 1a (all) and 1b (the lower-rate part), taken as printed.

The app cannot see the paper, so it asks. "Yes" to 1, 3 or 4, "no" to 2, "not sure" or no answer to any keeps the stop:
1. Is there a number in any box other than 1a and 1b? (2a to 2d capital gains, 3 return of capital, 4 tax withheld, 5 Form
   8995, 7 foreign tax, 9 and 10 liquidation, 12 and 13 exempt interest.)
2. Is every company and fund behind these dividends American? The name on the form is often the broker, so a US broker does
   not answer this. An Irish or Israeli fund can need Form 8621.
3. Is another person's name on the account, or does part of the money belong to someone else? (Not asked about the two people
   of one joint return.)
4. Did you sell any of these shares, or buy any and own them for less than 61 days so far? Or did you use options or short
   sales on them? Box 1b can then be too large. The rule: at least 61 days inside the 121 days that start 60 days before the
   ex-dividend date (2025 Form 1040 instructions, line 3a; 26 U.S.C. 1(h)(11)(B)(iii) with 246(c)). The day of sale counts,
   the day of purchase does not. A person who buys late and keeps the shares for 61 days passes, so buying is no stop by
   itself. Some preferred shares need 91 days in 181. A sale is a stop anyway: it is another kind of income.

Also a stop: any other kind of income, "something else", "I am not sure", and payments in lieu of dividends (Form 1099-MISC).
A line says: use the newest corrected form.

A note, not a stop: Israeli tax paid on US dividends. The app does not work out that credit, so the US tax shown can be higher
than needed, and relief on the Israeli side is not looked at. A stop here would stop nearly everybody who lives in Israel.
The result also says that a penalty for paying too little during the year (Form 2210) and payments for next year are not
worked out: usually no tax is taken from dividends when they are paid.

In plain words: a person with single US shares gets the dividends worked out. Many people with funds still get a stop,
because funds often fill boxes 2a, 5 or 7. The owner on this first version (form, 2026-12-28, relayed): "Yes, start small".

## 5. Figures and rules
| Item | Value | State |
|---|---|---|
| 0 percent up to (taxable income) | single and separate 49,450; joint and surviving spouse 98,900; head of household 66,200 | Rev. Proc. 2025-32 section 4.03 and 2026 Form 6251 lines 19; three or more other publishers agree |
| 15 percent up to; 20 percent above | single 545,500; joint 613,700; separate 306,850; head of household 579,600 | same, Form 6251 line 25 |
| Schedule B part II | needed above 1,500 of ordinary dividends. Part III stays needed for a foreign account at any amount, as today | 2026 Schedule B and instructions, final |
| Form 8960 line 2 | equals Form 1040 line 3b | 2026 form |
| Form 1116 exception (not used, see below) | dividend worksheet line 5 at most: joint 403,550; single and separate 201,775; head of household 201,750; and foreign dividends plus gains under 20,000 | ESTIMATED: IRS draft only; equals the 32 percent bracket starts |
| Worksheet for Line 18 | 20 percent group x 0.4595; 15 percent group x 0.5946; 0 percent group in full | ESTIMATED: IRS draft only |
| Its minimum tax version | x 0.1071, 0.2857, 0.4643 | ESTIMATED: IRS draft only |

Every source with its address and date: `docs/zt-dividends-sources.md`. ESTIMATED items do not ship (section 9). The 2025
instructions for Form 6251 (posted) print the same three minimum tax factors. Rules:
- Line 16: the 25-line dividend worksheet. With the exclusion, the Foreign Earned Income Tax Worksheet runs it on line 3, and
  the "capital gain excess" lowers the lower-rate amount first when dividends are more than taxable income.
- Form 1116 line 18: the worksheet applies when dividend worksheet line 5 is above zero and line 23 is below line 24. The app
  then always completes it, for the normal credit and for the minimum tax credit (own gate: Form 6251 line 38 below line 39
  and line 17 above zero; own factors). A person under the exception limit may leave it out, but with US dividends only it
  makes line 18 smaller and leaves line 17 alone, so either credit can only rise or stay. The total is the larger of (normal
  tax less credit) and (minimum tax less its credit), so it can never rise. One choice for both also meets any rule that asks
  for the same choice. The exception limits are therefore not needed in the engine. Foreign dividends would change this.
- Form 1116 lines 3e and 18 include the dividends; line 1a does not, because a dividend of a US company is US income
  (26 U.S.C. 861(a)(2)(A)).
- Form 6251 line 7 goes through Part III. For Form 2555 filers a worksheet comes first; lines 20 and 27 are not refigured.
- Dividends raise line 11b, so they reach the child credit limit and the senior deduction by themselves. The investment income
  tax also adds the excluded pay back; the app already does this (`niitAddBack`) and keeps doing it.
- Box 1b larger than box 1a is refused. An empty box 1b is 0.

## 6. Code points
- `data/tax-2026.json`: limits, rates, factors, each with a source. No number in `js/tax/`.
- `federal.js`: inputs `ordinaryDividends`, `qualifiedDividends`; lines 3a, 3b, 9; line 16 alone and in `feiWorksheet`;
  `form6251` line 7 and its inner credit; `scheduleB` part II.
- `form8960`: line 8 is set equal to line 1, so line 2 must be added; both spouse checks test `x.interest > 0`, so a couple with
  dividends and no interest would pass them unseen. Both must test all investment income, with a golden case.
- `otherIncome` and `spouseOtherIncome` stop three places apart from each other: `form8960`, `form6251`, `reviewChecks`. All
  three and the red stop read one shared condition (section 3), set in `lib/interview.js`.
- `ftc.js`: line 18. `optimize.js`: `grossIncomeAllSources` in `runOption` and in `coupleOption`.
- `select.js`, `form-maps.json`: Form 1040 lines 3a and 3b; Schedule B lines 5 and 6 (15 payer rows); Form 8960 line 2; Form 6251
  Part III and the rule that attaches it. `trace.js`: a dividends row and one sentence on the lower rates.
- Interview: a check-box question type and a "list contains" condition do not exist yet; `accounts` shows that a list can be
  stored. Dividend amounts are asked once per return. An answer that is hidden never reaches the engine.
- The Israeli tax question gets one sentence: leave out Israeli tax on dividends.
- `findings.js`: one stop code per case. `vault.js`: no schema change, lists of words are accepted.
- `css/app.css` has about 1,000 bytes left before its limit of 32,000. Payer names stay a handwritten step unless the owner asks.

## 7. Proof
A helper that never sees the app calculates every case from the IRS documents alone (pattern: `docs/zt-cases/`). Cases:
1. Exclusion only, dividends at 0 percent, and across the 0 and 15 percent limit.
2. Exclusion with dividends larger than taxable income (capital gain excess).
3. Credit only, below and above the exception limit, with and without the line 18 worksheet: the worksheet never costs more.
4. Exclusion plus credit; couple with both excluded and interest; separate return; head of household with children.
5. Across 15 and 20 percent with investment income tax due; Form 6251 Part III with and without a credit; a couple with dividends, no interest and
   a spouse whose status is unclear.
6. Schedule B at 1,500 and 1,501, and at 900 with an Israeli account; box 1b is 0; aged 65 with the senior deduction reduced.
7. Investment income tax with excluded pay: single, 130,000 excluded and 90,000 of dividends (20,000 over the limit, 760 of
   tax); and a separate return over 125,000.

Plus: one dollar below, on and above every limit; zero dividends keep every old golden return identical; a person with only
pay sees the same screens and the same numbers. Then the usual guards, browser proofs, offline and network proof.

## 8. Known limits, said on the screen
A person who can be claimed as a dependent keeps today's stop. There is no investment interest choice. The practice banner stays. No sentence tells a person what to do.

## 9. Open points
1. Closed 2026-12-28 (owner, form, relayed): "Yes, start small".
2. Closed 2026-12-28 (owner, form, relayed): "Name the forms". The cards name papers and forms and give no advice. A legal check,
   if wanted, goes to the internal contact.
3. The 2026 instructions for Forms 1040, 1116, 6251 and 8960 are drafts. No slice that changes a number on a screen may rest on
   a draft alone. ZT-DIV-2 may be built on them, because no screen reaches it. ZT-DIV-3 ships after the final text was
   compared. An ESTIMATED label for figures from a draft is not approved (CEO chat, 2026-12-28).
4. UNKNOWN: which copy of the dividend worksheet a Form 2555 filer uses for the line 18 tests. When both copies give the same
   answer it does not matter; otherwise the app stops.
5. Closed 2026-12-28: whether both credits need the same line 18 choice. The 2025 Form 6251 instructions do not say. The app
   makes the same choice for both (section 5), so the answer does not matter.

## 10. Attack on this plan (2026-12-28)
A fresh helper (Sonnet) read only this page and named tax rules from memory. The answers:

| Finding | Answer |
|---|---|
| No question collected the facts behind the stops | Fixed: four questions, section 4 |
| A US form does not prove a US company or fund | Fixed: question 2 |
| Joint accounts and money of others gave a figure | Fixed: question 3, now a stop |
| Shares held for a short time | Fixed: question 4, now a stop, with the sourced day count |
| The stop could lift with nothing ticked | Fixed: three conditions, section 3 |
| "Finished return"; penalty and Israeli side not named | Fixed: section 4 |
| No test for stops; ZT-DIV-3 had no "done when" | Fixed: section 3 |
| Schedule B with a foreign account | The app already does it (`scheduleB`); rule and test written down |
| Investment income tax with excluded pay | The app already does it (`niitAddBack`); test added |
| Drafts could reach a screen without a gate | Fixed: point 3; ZT-1116 now rests on posted text and the law |
| ZT-1116 "done when" could not be checked | Fixed: section 3 |
| The free choice on line 18 has thin support | Fixed: no choice is offered; the worksheet is always completed (section 5) |

A second review (2026-12-28) led to the split of ZT-1116, the trap in it, the narrower question 4 and the code gates of section 6.
