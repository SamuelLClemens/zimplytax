# ZimplyTax: late filing and penalties (research for Phase 1 of `docs/ROADMAP-AFTER-V1.md`)

Research date: 2026-12-04. Scope: federal, tax year 2026 first (owner decision 2026-12-04: 2025 and earlier
years later). This file is research input, not tax or legal advice, and nothing here changes the app.
Wording of any penalty text goes to Omer Hanegbi or Omri Siri before it ships.

Labels (same meaning as `docs/tax-rules-2026.md`, with the owner's 3-source rule applied):
- SOURCED: three or more independent primary sources (IRS pages, IRS publications, statute) agree. Listed.
- ONE SOURCE or TWO SOURCES: read, but fewer than three. Not shipped as a rule until a third source or G2 confirms.
- ESTIMATED: derived by reasoning from sourced text; the reasoning is shown.
- UNVERIFIED: not read, or the sources conflict. Not shipped, not guessed.

Method note: pages were read with a fetch tool on 2026-12-04. The eCFR and uscode.house.gov pages did not
load (redirect or HTTP 404), so no regulation text was read, and statute text was read only from the Cornell
mirror (law.cornell.edu) for IRC 6651, 6621 and 6622. Long pages came back truncated; quotes below are
verbatim only where marked, and anything taken from a tool summary is marked SUMMARY. Re-read each item on
the primary page before it is coded.

Source key (IRS unless stated; "reviewed" is the date on the page):
- [A2] Automatic 2-month extension page: https://www.irs.gov/individuals/international-taxpayers/us-citizens-and-resident-aliens-abroad-automatic-2-month-extension-of-time-to-file (reviewed 2026-02-07)
- [A6] Automatic 6-month extension page: https://www.irs.gov/individuals/international-taxpayers/us-citizens-and-resident-aliens-abroad-automatic-6-month-extension-of-time-to-file (2026-06-08)
- [ABR] https://www.irs.gov/individuals/international-taxpayers/us-citizens-and-resident-aliens-abroad (2026-10-20)
- [WHEN] https://www.irs.gov/individuals/international-taxpayers/us-citizens-and-resident-aliens-abroad-where-and-when-to-file-and-pay (2026-09-28)
- [E2350] https://www.irs.gov/individuals/international-taxpayers/extension-to-claim-foreign-earned-income-exclusion (2026-02-07)
- [TC304] Tax Topic 304: https://www.irs.gov/taxtopics/tc304 (2026-11-13)
- [P54] Publication 54 (12/2025): https://www.irs.gov/publications/p54
- [FTF] https://www.irs.gov/payments/failure-to-file-penalty (2026-12-02)
- [FTP] https://www.irs.gov/payments/failure-to-pay-penalty (2026-11-16)
- [S6651] IRC 6651, Cornell mirror: https://www.law.cornell.edu/uscode/text/26/6651 (no date shown)
- [RC] https://www.irs.gov/payments/penalty-relief-for-reasonable-cause (2026-06-21)
- [ADM] https://www.irs.gov/payments/administrative-penalty-relief (2026-11-16)
- [INT] https://www.irs.gov/payments/interest (2026-04-26)
- [QIR] https://www.irs.gov/payments/quarterly-interest-rates (2026-09-10)
- [IRB36] Rev. Rul. 2026-15 in IRB 2026-36: https://www.irs.gov/irb/2026-36_irb (2026-08-31)
- [RP25-32] Rev. Proc. 2025-32: https://www.irs.gov/irb/2025-45_IRB
- [REFUND] https://www.irs.gov/filing/time-you-can-claim-a-credit-or-refund (2026-06-27)
- [I2555], [I1116], [I8938]: instruction pages as in `docs/tax-rules-2026.md`; [P514] Publication 514 (2025 edition)
- [FBAR-IRS] https://www.irs.gov/businesses/small-businesses-self-employed/report-of-foreign-bank-and-financial-accounts-fbar (2026-07-30)
- [FINCEN-LATE] https://www.fincen.gov/filing-late and [FBAR-DUE] (in `docs/tax-rules-2026.md`)
- [SFO] Streamlined procedures: https://www.irs.gov/individuals/international-taxpayers/streamlined-filing-compliance-procedures (2026-07-11)
- [SFO-RES] https://www.irs.gov/individuals/international-taxpayers/us-taxpayers-residing-outside-the-united-states (2026-07-11)

## 1. Due dates for a US citizen or resident living abroad, tax year 2026

### 1.1 The dates (SOURCED where marked)
| Step | Rule | Date for tax year 2026 | Weekday (computed) | Status |
|---|---|---|---|---|
| Regular due date | April 15 after the year | April 15, 2027 | Thursday | SOURCED (A2, A6, ABR, P54 all name April 15) |
| Automatic extension for people abroad | 2 extra months to file and pay, no request; an attached statement says which of the two situations applies | June 15, 2027 | Tuesday | SOURCED: A2, TC304, P54, ABR (four IRS pages) |
| Form 4868 | Total of 6 months from April 15, so October 15, not June 15 plus 6 months; request by June 15; check the "out of the country" box; no extra time to pay | October 15, 2027 | Friday | SOURCED: P54, A6, ABR, TC304 (four IRS pages) |
| Form 2350 | For a person who expects to pass the bona fide residence or physical presence test only after the return is due: extension to 30 days after the date they can reasonably expect to qualify; filed by the due date (June 15 if tax home and abode are abroad on April 15); no extra time to pay | Person specific, not a fixed date | n/a | SOURCED: E2350, P54, and the Form 2350 landing page (three IRS pages; the form instructions page returned HTTP 404 and were not read) |
| Discretionary 2 more months | A letter to the IRS by the Form 4868 date; no reply unless denied; not available with an approved Form 2350 extension | December 15, 2027 | Wednesday | ONE SOURCE: Pub. 54 only. UNVERIFIED as a rule; not used by the app |

Weekdays computed from the calendar (2027-01-01 is a Friday). None of the four dates falls on a weekend.
Holidays: no IRS page read states a 2027 holiday shift. The rule that a Saturday, Sunday or legal holiday
moves the date to the next business day is SOURCED (P54, A2, A6, ABR).

Correction to the roadmap and brief: the roadmap and the filing brief call December 15 the date for Form 2350
or the bona fide residence extension. The IRS pages read say the Form 2350 extension runs to 30 days after the
expected qualifying date, and December 15 appears only as the Pub. 54 discretionary letter extension. The
two are different and the second is a single-source item.

### 1.2 Interest (SOURCED)
Interest on unpaid tax runs from the regular due date (April 15, 2027), even when the person has the June 15
extension or an October 15 Form 4868 extension. Sources: A2, TC304, P54, ABR, A6, [WHEN] and [INT] (more
than five IRS pages). Rate: section 8 of this file.

### 1.3 The rule the app should use as the "late" trigger (proposal)
The trigger comes from answers, never from a guess (roadmap rule). Inputs: tax year, tax home abroad
(already asked), the date the person files (their device date, confirmed by them), whether the automatic
June 15 statement applies, and whether they filed Form 4868 or Form 2350.

1. Person with a foreign tax home who attaches the statement: the filing deadline for 2026 is June 15, 2027.
   Late means a filing date after June 15, 2027.
2. The same person with Form 4868 filed by June 15, 2027: deadline October 15, 2027.
3. Person with an approved Form 2350 extension: the deadline is the date on the approved form; the app cannot
   compute it and must ask for it.
4. Person with no foreign tax home on the regular date: April 15, 2027 (the automatic extension is not
   available), then October 15, 2027 with Form 4868.
5. The app never decides that an extension was "accepted": the 2-month extension needs no approval, Form 4868
   is accepted on filing (see [A6] and [P54]), and Form 2350 needs IRS approval. State each as "you told me".

Open point for Omer Hanegbi or Omri Siri: whether the app may say "you are late". Facts, not conclusions, are
shown until they decide (section 8).

## 2. Penalties and interest

### 2.1 Failure to file, IRC 6651(a)(1)
- Rate: 5 percent of the unpaid tax for each month or part of a month the return is late; cap 25 percent.
  SOURCED: [FTF], [S6651], and [TC304]/[P54] for people abroad (statute and IRS page agree).
- Combined with failure to pay: the failure-to-file penalty is reduced by the failure-to-pay penalty for the
  same month, so the two together are 5 percent a month (4.5 plus 0.5) and failure to file reaches its cap
  after 5 months. SOURCED: [FTF], [FTP] and [S6651] subsection (c)(1).
- Fraud rate (15 percent, cap 75 percent): ONE SOURCE (statute text only). Not used; the app does not
  compute fraud penalties.
- Base: the tax required on the return, less payments made on time (withholding, estimated tax) and
  refundable credits. SOURCED: [FTF] calculation section and [S6651] subsection (b)(1), so a person whose
  withholding covers the tax has a zero base (see 2.4).

### 2.2 Minimum penalty, returns more than 60 days late
- Rule: when more than 60 days late the penalty is not less than the lesser of a fixed dollar amount or 100
  percent of the tax required. SOURCED: [FTF] and [S6651] (flush language, dollar figure indexed by
  subsection (j)).
- Amount for returns due in 2026 (tax year 2025): $525 ([FTF], row "After 12/31/2025"; earlier rows on the
  same page: $510 for 2025, $485 for 2024, $450 for 2023). ONE SOURCE for the 2026 row.
- Amount for returns due in 2027 (tax year 2026): $535 per a tool summary of Rev. Proc. 2025-32 section 4.52.
  UNVERIFIED: the section text was not read verbatim and [FTF] shows $525 with no end date. Do not ship a
  figure until section 4.52 or the 2026 Form 1040 instructions are read. The app shows "a minimum applies"
  without a number until then.

### 2.3 Failure to pay, IRC 6651(a)(2)
- Rate: 0.5 percent of the unpaid tax per month or part of a month, cap 25 percent. SOURCED: [FTP], [S6651],
  [FTF] (the interaction line).
- 0.25 percent a month during an approved installment agreement (return filed on time including extensions);
  1 percent a month starting 10 days after a notice of intent to levy. SOURCED: [FTP] and [S6651] (h) and (d).
  Two sources; the app does not model these two cases.
- An extension to file is not an extension to pay. SOURCED: [FTP], [A6], [TC304], [P54] (Form 4868: "not an
  extension of time to pay").

### 2.4 No tax due, or a refund
- Statutory mechanics: both penalties are a percentage of the tax not paid on time, so there is no base when
  withholding or credits cover the tax. Derived from [FTF] calculation text and [S6651] (b)(1).
- No IRS sentence saying "no penalty when you are owed a refund" was found in the pages read (the Form 1040
  instructions "Interest and Penalties" section could not be read). Label: ESTIMATED, reasoning above. Read the
  2026 Form 1040 instructions before the app says it in plain words.
- Consequence for the first user: a W-2 worker abroad whose withholding exceeds the tax, or who owes nothing
  after the FEIE, has no unpaid tax; the practical cost of being late is on the refund and election side
  (section 3), not the penalty side.

### 2.5 Which date starts the clock for a person abroad
- Interest: April 15 (SOURCED, section 1.2).
- Failure to file: the statute measures it from the due date "determined with regard to any extension of time
  for filing" ([S6651] (a)(1)) and [FTF] says "including extensions". With A2, TC304 and P54 describing the 2
  months as an extension to file, the clock for a filer with the automatic extension starts after June 15,
  2027. ESTIMATED (inference from those pages; no IRS page says it in one sentence).
- Failure to pay: CONFLICT. [P54] (read by one reader) says the penalty for paying late is assessed from the
  extended date, June 15, for people with the 2-month extension. [A6] says "interest and penalties are
  assessed from the original due date." The two IRS pages disagree in wording. UNVERIFIED. The app uses the
  prudent reading for a worst case (April 15) and says it may be June 15, as an ESTIMATED range, until G2 or the
  2026 Form 1040 instructions settle it.

### 2.6 Relief
- Reasonable cause: ordinary care and prudence and still unable to file or pay; lack of funds alone is not
  enough. SOURCED: [RC], [S6651] ("reasonable cause and not due to willful neglect"), [ADM] (third source).
- First-time abatement is being replaced by Automatic Exemption from Penalty for 2025 tax-year returns and
  later, for filers with timely returns and payments in the three prior years, per [ADM] (2026-11-16). ONE
  SOURCE. The app does not promise either; it can say "ask the IRS about penalty relief" (wording for G1).
- Interest is not removed for reasonable cause or first-time relief; it is reduced only when the related
  penalty is reduced. [INT]. ONE SOURCE.

### 2.7 Interest rate source
- Rule: underpayment rate is the federal short-term rate plus 3 percentage points, compounded daily (IRC 6621,
  6622 on Cornell; [QIR] states the same formula and daily compounding). Two sources plus statute: SOURCED for
  the formula.
- Rate in force for the quarter starting 2026-10-01: 7 percent, Rev. Rul. 2026-15, IRB 2026-36 (dated
  2026-08-31); [QIR] shows 7, 6, 7, 7 percent for the four quarters of 2026. TWO SOURCES. The 2027 quarterly
  rates are not published on the pages read.
- Where the app reads it: the rate changes every quarter, so it is a dated table in `data/` with the source
  link and quarter, never a constant. Source for updates: the "Quarterly interest rates" page and the
  Revenue Ruling for each quarter.
- Amounts: the app computes interest only as an ESTIMATED figure from the entered amount, a payment date and
  the dated rate table, daily compounding, and labels it as an estimate.

## 3. Effect of late filing on elections, refunds and credits

### 3.1 FEIE and Form 2555 (UNVERIFIED in part)
- SOURCED (I2555, P54 chapter 4 "Valid election"): the choice to claim the exclusion must usually be made on a
  timely filed return (including extensions), or on a return amending a timely filed return, and a valid
  election means Form 2555 attached to the return or an amended return. The instructions add that exceptions
  exist and point to Pub. 54.
- UNVERIFIED: the late-return exception (an election made on a late-filed return when the IRS has not yet
  notified the person that the exclusion was not properly elected). The regulation (26 CFR 1.911-7) did not
  load, and no IRS page read states the exception. Do not tell the user "you can still claim the FEIE" or "you
  lost the FEIE". Show "ask a tax professional" and the facts above. Only two IRS pages were read on the election rule (I2555 and P54), so it is TWO SOURCES at best.
- Amended return after qualifying: Form 1040-X within 3 years of filing the original or 2 years of payment,
  whichever is later ([I2555], SOURCED with the refund page).
- Consequence for the app: a late first-time election is the main risk for the first user. G2 must confirm
  the exception and its wording before the app tells anyone anything about it.

### 3.2 Foreign tax credit and Form 1116 (SOURCED, secondary)
- The choice to claim the credit, or to change between credit and deduction, may be made until the end of the
  special 10-year period counted from the regular due date of the return (without extensions); a change to a
  deduction follows the ordinary 3-year rule. Sources: [I1116], [P54] chapter 5, [P514]. Three IRS
  publications, all quoting IRC 6511(d)(3); the statute text itself was not read. SOURCED, with note that
  Treasury Decision 9959 and Notices 2023-55 and 2023-80 changed some FTC rules and were not read.
- Carryback 1 year and carryforward 10 years (P54). ONE SOURCE here; already in `tax-rules-2026.md`.
- Claiming the credit on income that could have been excluded may be treated as revoking the FEIE (P54, in
  `tax-rules-2026.md`).

### 3.3 Refunds and credits, IRC 6511 (partly ESTIMATED)
- A claim must be filed within 3 years of the original return or 2 years of payment, whichever is later; a
  refund is limited to tax paid in the 3 years before the claim plus extension time. SOURCED in substance by
  [REFUND] (one IRS page, which lists IRC 6511 and 6513 as authority) and the Form 2555 amended-return text
  ([I2555]); statute not read. TWO SOURCES.
- Withholding and estimated tax count as paid on the return due date ([REFUND]).
- ESTIMATED (derived from the two lines above): for a return filed more than 3 years after its due date, the
  look-back reaches no payment, so a refund is lost. The IRS page does not say this sentence. The app shows
  this only as an estimate with the reasoning until the statute is read. It matters for 2025 and earlier years
  only; a 2026 return filed in 2027 is inside the window.
- Credits that depend on a timely or valid claim (child tax credit and Schedule 8812 with the FEIE, earned
  income credit) follow the same refund limits. ESTIMATED; not separately sourced.

## 4. FBAR and Form 8938 late, and the streamlined procedures

### 4.1 FBAR (FinCEN Form 114)
- Due April 15 with an automatic extension to October 15, no request needed. SOURCED: [FBAR-IRS], [FBAR-DUE]
  (FinCEN notices) and [P54].
- A late or missing FBAR is a violation that may bring penalties; file late reports as soon as possible when
  not under contact; the late report is filed electronically, "Other" selected, with a written explanation
  ([FBAR-IRS], [FINCEN-LATE]). TWO SOURCES.
- Penalty amounts (non-willful, 31 USC 5321(a)(5), inflation adjusted): UNVERIFIED. The regulation and statute
  did not load, and the IRS page only says amounts are adjusted for inflation. Do not state a figure.
- FBAR is filed online by the person (T4 in `docs/PLAN.md`); the app never files it. FBAR late help is
  therefore text and the streamlined route, not a form.

### 4.2 Form 8938
- Penalty $10,000 for failure to file; up to $50,000 more if it continues after IRS notice (already SOURCED in
  `tax-rules-2026.md` [I8938]); reasonable cause is a defence. Read from the Form 8938 instructions; this
  session's read of the penalty and limitation text came through a tool summary, so ONE SOURCE.
- Effect on the assessment period (the statute of limitations stays open until the form is filed): UNVERIFIED.
  [P54] says late international information returns can suspend or extend the assessment period, but IRC
  6501(c)(8) was not read.
- Form 8938 goes with the return; a late return carries it late. The app's existing worksheet applies.

### 4.3 Streamlined Foreign Offshore Procedures (TWO IRS PAGES, same program)
Read on [SFO] and [SFO-RES]. Both pages are the program itself, so this is the program's own text, but it is
two pages, not three independent sources. Label: TWO SOURCES; G2 to confirm against the Streamlined FAQ page
(not fetched) before the app shows it.
- Who: a US citizen or green card holder who lived outside the US in any one of the last 3 years for which
  the return due date has passed, with no US abode and at least 330 full days outside the US in that year;
  for joint filers, both spouses must meet the non-residency test.
- Conduct: the person must certify that the failure to file, report all income, pay tax and file
  information returns, including FBARs, was non-willful (negligence, inadvertence, mistake or good-faith
  misunderstanding) on Form 14653, signed under the certification wording of that form.
- What to file: delinquent or amended returns for each of the most recent 3 years with all required
  information returns (Form 8938 where required), and delinquent FBARs for each of the most recent 6 years
  whose due date has passed. Form 14653 with a copy attached to each tax return and information return, not to
  the FBARs. Returns are paper-mailed, with "Streamlined Foreign Offshore" written in red at the top of the
  first page, to the Austin, TX address on the program page (the page lists Stop 6063 AUSC; re-read at build
  time). FBARs go through BSA E-Filing, "Other", with the text "Streamlined Filing Compliance Procedures".
- Cost: all tax and interest due must be paid. For these foreign-resident filers the program page lists no
  miscellaneous offshore penalty, and says the filers are not subject to failure-to-file, failure-to-pay,
  accuracy-related, information-return or FBAR penalties. Exceptions: penalties already assessed are not
  abated, and relief can be lost if an examination finds fraud or a willful FBAR violation.
- Not eligible: a person under a civil examination for any year, or under criminal investigation.
- No end date or 2026-specific change is on the page. OVDP closed on 2018-09-28 (program page).
- Section 965 (the transition tax) must be addressed where it applies; not read in detail.

The app does not decide non-willfulness. Whether the app may say "this program may fit you" is a legal
question (section 8).

## 5. What changes in the filled forms for a late return (proposal, partly UNVERIFIED)
- No new IRS form is needed for a late 2026 return except what is listed above; the same Form 1040 and
  schedules are filled and mailed. Where to mail a late return: the same address as an on-time return for the
  person's situation ([WHEN]); a Form 2555 filer uses the Austin address already in the app. Re-check in January
  2027 (finding F11 in `docs/audit-v1.md`).
- Attachments the late path may add: the June 15 statement ([A2], SOURCED), a Form 14653 and a "Streamlined
  Foreign Offshore" mark for a streamlined filing (4.3), a reasonable-cause statement if the person chooses
  to include one (the IRS delinquent-submission page covers information returns, not the FBAR).
- The result screen for a late person says in plain words: the deadline that applied to them, the number of
  months late, whether any tax is unpaid, and interest as an ESTIMATED figure. Penalty amounts only when
  the inputs give an exact figure (an amount owed, both dates); otherwise a range labelled ESTIMATED.
  The interest and penalty rules above (2.1 to 2.7) feed it.

## 6. Proposal for later prior-year (2025) support (proposal only, not a build)
Owner decision 2026-12-04: tax year 2026 first, 2025 later. Prior-year support is more than a late-filing
screen: it needs the year's forms, figures and engine data.

What a prior year needs:
- Forms: that year's Form 1040, Schedules 1, 3 and B, Form 2555, Form 1116 (the 2025 edition is already in
  `site/forms/2026/` for the 2026 return), Schedule 8812 and Schedule 1-A or the Additional Medicare form
  where the app computes them. Field maps are built from the real PDF of that year, never copied from 2026.
- Figures for the year, each with a source, in `site/data/tax-2025.json` in the same shape as
  `tax-2026.json`: standard deduction, brackets and Tax Table method, FEIE maximum, housing limits and base
  amount, child tax credit and phase-outs, senior deduction and tips and overtime items for that year, FBAR
  and 8938 thresholds, interest and penalty figures for the dates the person files.
- Engine: take the year as an input (`tax-function.js` `fig` reads from the year's file); the engine must not
  hold year-specific literals. Forms and interview wording that mention "2026" become year-driven.
- Interview: ask which year, and show only questions that existed that year.
- Golden returns for that year, hand-checked, fictional, and a failing test blocks the PR.

Slice breakdown (each one slice, own PR):
- L1: this document's section 1 trigger and a "which year and when are you filing" question; no new forms.
  Done: a person with a 2026 return filing after June 15, 2027 sees the right deadline and the facts of
  sections 1 and 2, with `UNVERIFIED` items shown as "ask a professional".
- L2: year-driven engine (move literals to data) with 2026 unchanged. Done: all existing golden tests pass
  unchanged.
- L3: 2025 data file with sources, and 2025 engine goldens. Done: 6 hand-checked 2025 returns pass.
- L4: 2025 forms and field maps from the real 2025 PDFs, read-back test. Done: PDF values equal the engine
  for every 2025 golden return.
- L5: the late screen (penalty and interest ranges, relief text for G1, streamlined pointer if G1 allows).
  Done: amounts equal hand calculations for the dated inputs, wording signed.
- L6: the delinquent FBAR worksheet for prior years and the streamlined checklist (text only).

## 7. UNVERIFIED and open items (not read, not guessed)
- U-L1: 26 CFR 1.911-7 and the late-return exception for the FEIE election (3.1).
- U-L2: statute text of IRC 6511, 6513, 6501(c)(8), 6038D, 31 USC 5321 and the current FBAR penalty amounts.
- U-L3: indexed minimum penalty for returns due in 2027 (Rev. Proc. 2025-32 section 4.52, summary only).
- U-L4: the failure-to-pay start date for a person with the automatic extension (April 15 or June 15); the
  two IRS pages differ.
- U-L5: whether an IRS sentence confirms "no penalty on a refund return" (Form 1040 instructions).
- U-L6: Form 2350 and Form 4868 instruction pages (HTTP 404 on the URLs tried).
- U-L7: Streamlined FAQ page, section 965 detail, and whether the mailing address changed.
- U-L8: the 2027 quarterly interest rates (not yet published).
- U-L9: Pub. 54's discretionary December 15 letter extension (one source).
- U-L10: Treasury Decision 9959 and Notices 2023-55 and 2023-80 effect on the 10-year FTC claim period.

## 8. Questions for Omer Hanegbi or Omri Siri (listed, not answered)
1. May the app tell a person "you are late", or must it show only the dates and the facts and say to ask a
   professional?
2. May the app mention the Streamlined Foreign Offshore Procedures and the non-willful certification at all,
   and in what words, given that the certification is made under penalty of perjury on Form 14653?
3. May the app show penalty and interest amounts as estimates, and what wording and disclaimer must sit next to
   them ("maximum", "could be", "estimate")?
4. May the app mention penalty relief (reasonable cause, automatic exemption), without promising any result?
5. Wording about a lost refund or a lost FEIE election, both of which depend on UNVERIFIED rules (3.1, 3.3).

## 9. How this changes the earlier docs
Nothing in `docs/PLAN.md`, `docs/tax-rules-2026.md` or the code changes in this slice. The roadmap's "Dec 15"
line for Form 2350 should be corrected in the slice that builds L1 (see 1.1).
